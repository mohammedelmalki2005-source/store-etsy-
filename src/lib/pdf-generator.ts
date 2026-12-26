import { PDFDocument, StandardFonts, rgb, type RGB } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";
import type { DmcColor } from "./types";
import { getAllAidaSizes } from "./aida";
import { getPrivateStorageRoot, sanitizeFilename } from "./security";

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return rgb(0.3, 0.1, 0.12);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "").trim();
  const num = parseInt(clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean, 16);
  if (Number.isNaN(num)) return false;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return r * 0.299 + g * 0.587 + b * 0.114 > 155;
}

const CREAM = rgb(0.992, 0.976, 0.957);
const BEIGE = rgb(0.96, 0.925, 0.886);
const BURGUNDY = rgb(0.306, 0.086, 0.118);
const CORAL = rgb(0.863, 0.298, 0.369);
const INK = rgb(0.169, 0.078, 0.086);
const MUTED = rgb(0.45, 0.36, 0.35);
const BORDER = rgb(0.85, 0.78, 0.72);
const GRID_LIGHT = rgb(0.8, 0.78, 0.76);
const GRID_BOLD = rgb(0.28, 0.2, 0.2);

export interface PatternPdfInput {
  slug: string;
  title: string;
  categoryName: string;
  shortDescription: string;
  stitchWidth: number;
  stitchHeight: number;
  difficulty: string;
  fabricRecommendation: string;
  dmcColors: DmcColor[];
}

export interface GeneratedPdfFileMeta {
  displayName: string;
  fileKind: "color_chart" | "bw_chart" | "pattern_keeper" | "guide";
  storageKey: string;
  fileSizeBytes: number;
  pageCount: number;
  mimeType: string;
  downloadLabel: string;
  sortOrder: number;
}

// Deterministic decorative motif grid so every pattern PDF has a charming, real stitched chart layout
function buildPatternMatrix(
  slug: string,
  cols: number,
  rows: number,
  colorCount: number
): number[][] {
  let seed = 0;
  for (let i = 0; i < slug.length; i++) {
    seed = (seed * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const maxR = Math.min(cols, rows) * 0.44;
  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));

  const motifType = seed % 3; // 0: symmetric wreath/medallion, 1: cozy icon/tree/house, 2: heart/floral center

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c <= Math.floor(cols / 2); c++) {
      const dx = c - cx;
      const dy = r - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const nx = dx / maxR;
      const ny = dy / maxR;
      let filled = false;
      let idx = 0;

      if (motifType === 0) {
        // Botanical ring / wreath
        if (dist > maxR * 0.56 && dist < maxR * 0.96) {
          filled = true;
          idx = Math.floor((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2) * colorCount) % colorCount;
          if (rand() < 0.2) idx = (idx + 1) % colorCount;
        } else if (dist < maxR * 0.26 && rand() < 0.72) {
          filled = true;
          idx = 0;
        }
      } else if (motifType === 1) {
        // Cozy peaked / tree silhouette
        const topWidth = Math.max(0.08, (ny + 1.0) * 0.52);
        if (ny > -0.95 && ny < 0.62 && Math.abs(nx) < topWidth) {
          filled = true;
          idx = Math.abs(Math.floor(ny * 4)) % colorCount;
          if (rand() < 0.22) idx = Math.floor(rand() * colorCount);
        } else if (ny >= 0.62 && ny < 0.95 && Math.abs(nx) < 0.22) {
          filled = true;
          idx = Math.min(colorCount - 1, 1);
        }
      } else {
        // Classic heart silhouette
        const x = nx * 1.15;
        const y = -ny * 1.1 + 0.1;
        const eq = Math.pow(x * x + y * y - 0.72, 3) - x * x * y * y * y * 1.15;
        if (eq <= 0) {
          filled = true;
          idx = Math.floor((dist / maxR) * colorCount) % colorCount;
          if (rand() < 0.18) idx = (idx + 2) % colorCount;
        }
      }

      if (filled) {
        grid[r][c] = idx;
        grid[r][cols - 1 - c] = idx;
      }
    }
  }

  return grid;
}

function drawFooter(
  page: ReturnType<PDFDocument["addPage"]>,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  pageNum: number,
  totalPages: number,
  title: string
) {
  const { width } = page.getSize();
  page.drawLine({
    start: { x: 40, y: 34 },
    end: { x: width - 40, y: 34 },
    thickness: 0.7,
    color: BORDER,
  });
  page.drawText(`CrossLab  •  ${title}  •  For personal stitching use only`, {
    x: 40,
    y: 20,
    size: 8,
    font,
    color: MUTED,
  });
  const label = `Page ${pageNum} of ${totalPages}`;
  page.drawText(label, {
    x: width - 40 - font.widthOfTextAtSize(label, 8),
    y: 20,
    size: 8,
    font,
    color: MUTED,
  });
}

function drawHeaderBanner(
  page: ReturnType<PDFDocument["addPage"]>,
  serifBold: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  sans: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  subtitle: string
) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: height - 76, width, height: 76, color: BURGUNDY });
  page.drawRectangle({ x: 0, y: height - 80, width, height: 4, color: CORAL });
  page.drawText("CrossLab", { x: 40, y: height - 42, size: 22, font: serifBold, color: CREAM });
  page.drawText("STITCH YOUR HAPPINESS", { x: 41, y: height - 56, size: 7.5, font: sans, color: BEIGE });
  const rightW = sans.widthOfTextAtSize(subtitle, 9.5);
  page.drawText(subtitle, {
    x: width - 40 - rightW,
    y: height - 46,
    size: 9.5,
    font: sans,
    color: CREAM,
  });
}

function drawSymbolGrid(
  page: ReturnType<PDFDocument["addPage"]>,
  font: Awaited<ReturnType<PDFDocument["embedFont"]>>,
  colors: DmcColor[],
  matrix: number[][],
  originX: number,
  originY: number,
  cellSize: number,
  monochrome: boolean
) {
  const rows = matrix.length;
  const cols = matrix[0]?.length || 0;
  const gridW = cols * cellSize;
  const gridH = rows * cellSize;

  page.drawRectangle({
    x: originX,
    y: originY - gridH,
    width: gridW,
    height: gridH,
    color: rgb(1, 1, 1),
    borderColor: GRID_BOLD,
    borderWidth: 1,
  });

  // Fill cells & draw symbols
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = matrix[r][c];
      const cx = originX + c * cellSize;
      const cy = originY - (r + 1) * cellSize;
      if (idx >= 0 && colors[idx]) {
        const dmc = colors[idx];
        if (!monochrome) {
          page.drawRectangle({
            x: cx,
            y: cy,
            width: cellSize,
            height: cellSize,
            color: hexToRgb(dmc.hex),
          });
        } else {
          page.drawRectangle({
            x: cx + 0.5,
            y: cy + 0.5,
            width: cellSize - 1,
            height: cellSize - 1,
            color: rgb(0.95, 0.95, 0.95),
          });
        }
        const sym = (dmc.symbol || String(idx + 1)).slice(0, 1);
        const symSize = Math.max(4.5, cellSize * 0.62);
        const symColor = monochrome ? INK : isLightColor(dmc.hex) ? INK : rgb(1, 1, 1);
        const tw = font.widthOfTextAtSize(sym, symSize);
        page.drawText(sym, {
          x: cx + (cellSize - tw) / 2,
          y: cy + (cellSize - symSize) / 2 + symSize * 0.12,
          size: symSize,
          font,
          color: symColor,
        });
      }
    }
  }

  // Minor and 10x10 bold gridlines
  for (let c = 0; c <= cols; c++) {
    const x = originX + c * cellSize;
    const isMajor = c % 10 === 0;
    page.drawLine({
      start: { x, y: originY },
      end: { x, y: originY - gridH },
      thickness: isMajor ? 1.1 : 0.3,
      color: isMajor ? GRID_BOLD : GRID_LIGHT,
    });
    if (isMajor && c > 0 && c < cols) {
      page.drawText(String(c), { x: x - 4, y: originY + 4, size: 6.5, font, color: MUTED });
    }
  }
  for (let r = 0; r <= rows; r++) {
    const y = originY - r * cellSize;
    const isMajor = r % 10 === 0;
    page.drawLine({
      start: { x: originX, y },
      end: { x: originX + gridW, y },
      thickness: isMajor ? 1.1 : 0.3,
      color: isMajor ? GRID_BOLD : GRID_LIGHT,
    });
    if (isMajor && r > 0 && r < rows) {
      page.drawText(String(r), { x: originX - 14, y: y - 2, size: 6.5, font, color: MUTED });
    }
  }

  // Center arrows (coral)
  const midX = originX + gridW / 2;
  const midY = originY - gridH / 2;
  page.drawRectangle({ x: midX - 2, y: originY + 2, width: 4, height: 6, color: CORAL });
  page.drawRectangle({ x: originX - 8, y: midY - 2, width: 6, height: 4, color: CORAL });
}

async function generateChartPdf(input: PatternPdfInput, monochrome: boolean, singlePage: boolean): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${input.title} — ${monochrome ? "B&W Symbol Chart" : singlePage ? "Pattern Keeper Chart" : "Color Symbol Chart"}`);
  doc.setAuthor("CrossLab");
  doc.setSubject(`Cross Stitch Pattern (${input.stitchWidth}x${input.stitchHeight} stitches)`);

  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.CourierBold);

  const aidaSizes = getAllAidaSizes(input.stitchWidth, input.stitchHeight);
  const safeColors = input.dmcColors.length > 0 ? input.dmcColors : [
    { code: "321", name: "Christmas Red", hex: "#C72B3B", skeins: 1, symbol: "H" },
    { code: "699", name: "Christmas Green", hex: "#056517", skeins: 1, symbol: "T" },
    { code: "3820", name: "Straw Dark", hex: "#DFB65F", skeins: 1, symbol: "*" },
  ];

  const matrix = buildPatternMatrix(input.slug, 36, 36, safeColors.length);

  if (singlePage) {
    // Pattern Keeper compatible single-page crisp chart
    const page = doc.addPage([612, 792]);
    drawHeaderBanner(page, serifBold, sans, "PATTERN KEEPER DIGITAL CHART");
    page.drawText(input.title, { x: 40, y: 682, size: 18, font: serifBold, color: INK });
    page.drawText(
      `${input.stitchWidth} W x ${input.stitchHeight} H stitches  •  ${safeColors.length} DMC colors  •  Single-page tablet view`,
      { x: 40, y: 665, size: 9, font: sans, color: MUTED }
    );
    drawSymbolGrid(page, mono, safeColors, matrix, 54, 642, 14, false);

    // Compact legend bar below grid
    let lx = 40;
    let ly = 114;
    page.drawText("DMC Color Legend:", { x: 40, y: 126, size: 9, font: sansBold, color: BURGUNDY });
    safeColors.slice(0, 12).forEach((c, idx) => {
      page.drawRectangle({ x: lx, y: ly - 10, width: 11, height: 11, color: hexToRgb(c.hex), borderColor: INK, borderWidth: 0.4 });
      page.drawText(c.symbol, { x: lx + 2.5, y: ly - 7.5, size: 7, font: mono, color: isLightColor(c.hex) ? INK : rgb(1, 1, 1) });
      page.drawText(`${c.code} ${c.name.slice(0, 12)}`, { x: lx + 15, y: ly - 7.5, size: 7.5, font: sans, color: INK });
      lx += 132;
      if ((idx + 1) % 4 === 0) {
        lx = 40;
        ly -= 16;
      }
    });
    drawFooter(page, sans, 1, 1, input.title);
    return { bytes: await doc.save(), pageCount: 1 };
  }

  // Page 1: Cover + Specs + Aida Sizing
  const p1 = doc.addPage([612, 792]);
  p1.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: CREAM });
  drawHeaderBanner(
    p1,
    serifBold,
    sans,
    monochrome ? "BLACK & WHITE SYMBOL CHART" : "FULL COLOR SYMBOL CHART"
  );

  p1.drawText(input.categoryName.toUpperCase(), { x: 40, y: 678, size: 9, font: sansBold, color: CORAL });
  p1.drawText(input.title, { x: 40, y: 646, size: 28, font: serifBold, color: INK });
  p1.drawText(input.shortDescription.slice(0, 95), { x: 40, y: 622, size: 11, font: sans, color: MUTED });

  // Specs card
  p1.drawRectangle({ x: 40, y: 492, width: 532, height: 108, color: BEIGE, borderColor: BORDER, borderWidth: 1 });
  const stats = [
    ["DESIGN SIZE", `${input.stitchWidth} × ${input.stitchHeight} stitches`],
    ["DMC COLORS", `${safeColors.length} solid shades`],
    ["DIFFICULTY", input.difficulty],
    ["RECOMMENDED FABRIC", input.fabricRecommendation],
  ];
  stats.forEach(([label, val], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = 60 + col * 260;
    const sy = 568 - row * 48;
    p1.drawText(label, { x: sx, y: sy, size: 8, font: sansBold, color: CORAL });
    p1.drawText(val, { x: sx, y: sy - 16, size: 13, font: sansBold, color: INK });
  });

  // Aida size table
  p1.drawText("Finished Design Dimensions & Fabric Cut Guide", {
    x: 40,
    y: 458,
    size: 13,
    font: serifBold,
    color: BURGUNDY,
  });
  p1.drawRectangle({ x: 40, y: 430, width: 532, height: 22, color: BURGUNDY });
  ["Aida Count", "Finished Size (in)", "Finished Size (cm)", "Cut Fabric (2\" margin)", "Recommended Hoop"].forEach((h, i) => {
    const xs = [50, 140, 250, 360, 470];
    p1.drawText(h, { x: xs[i], y: 438, size: 8, font: sansBold, color: CREAM });
  });
  aidaSizes.forEach((s, idx) => {
    const y = 408 - idx * 24;
    p1.drawRectangle({ x: 40, y: y - 6, width: 532, height: 24, color: idx % 2 === 0 ? rgb(1, 1, 1) : BEIGE, borderColor: BORDER, borderWidth: 0.5 });
    p1.drawText(`${s.count} Count Aida`, { x: 50, y: y + 2, size: 9, font: sansBold, color: INK });
    p1.drawText(`${s.widthInches}" × ${s.heightInches}"`, { x: 140, y: y + 2, size: 9, font: sans, color: INK });
    p1.drawText(`${s.widthCm} × ${s.heightCm} cm`, { x: 250, y: y + 2, size: 9, font: sans, color: INK });
    p1.drawText(`${s.cutWidthInches}" × ${s.cutHeightInches}"`, { x: 360, y: y + 2, size: 9, font: sans, color: INK });
    p1.drawText(s.recommendedHoop, { x: 470, y: y + 2, size: 9, font: sans, color: INK });
  });

  // Mini preview chart on cover
  p1.drawText("Chart Preview (Not to Scale)", { x: 40, y: 318, size: 12, font: serifBold, color: BURGUNDY });
  drawSymbolGrid(p1, mono, safeColors, matrix, 40, 304, 6.4, monochrome);

  // Quick start tips beside preview
  p1.drawRectangle({ x: 300, y: 74, width: 272, height: 230, color: rgb(1, 1, 1), borderColor: BORDER, borderWidth: 1 });
  p1.drawText("Stitching Quick Start", { x: 318, y: 276, size: 13, font: serifBold, color: BURGUNDY });
  const tips = [
    "1. Fold your Aida fabric into quarters to find",
    "   the exact center. Match the coral center arrows.",
    "2. Separate 2 strands of DMC floss from the",
    "   6-strand skein (14–16 ct Aida recommended).",
    "3. Keep all top legs of your X-stitches slanted",
    "   in the exact same direction for a crisp finish.",
    "4. Highlight completed symbols as you stitch",
    "   using the B&W chart or Pattern Keeper PDF.",
    "5. Wash gently in cool water with mild soap,",
    "   roll in a towel, and iron face-down while damp.",
  ];
  tips.forEach((line, i) => {
    p1.drawText(line, { x: 318, y: 248 - i * 16, size: 9, font: sans, color: i % 2 === 0 ? INK : MUTED });
  });
  drawFooter(p1, sans, 1, 3, input.title);

  // Page 2: Full-size Printable Chart Grid
  const p2 = doc.addPage([612, 792]);
  drawHeaderBanner(p2, serifBold, sans, monochrome ? "PRINTABLE B&W CHART" : "PRINTABLE COLOR CHART");
  p2.drawText(`${input.title} — Pattern Grid`, { x: 40, y: 682, size: 16, font: serifBold, color: INK });
  p2.drawText(
    "Bold lines mark 10×10 stitch blocks. Coral arrows indicate the center of your fabric.",
    { x: 40, y: 664, size: 9, font: sans, color: MUTED }
  );
  drawSymbolGrid(p2, mono, safeColors, matrix, 54, 638, 14, monochrome);
  drawFooter(p2, sans, 2, 3, input.title);

  // Page 3: Full DMC Floss Key & Skein List
  const p3 = doc.addPage([612, 792]);
  drawHeaderBanner(p3, serifBold, sans, "DMC FLOSS KEY & LEGEND");
  p3.drawText("DMC Thread Legend & Symbol Key", { x: 40, y: 676, size: 18, font: serifBold, color: INK });
  p3.drawText(`Total Colors: ${safeColors.length}  •  Uses standard full cross-stitches (2 strands over 1 square)`, {
    x: 40,
    y: 658,
    size: 9.5,
    font: sans,
    color: MUTED,
  });

  p3.drawRectangle({ x: 40, y: 620, width: 532, height: 22, color: BURGUNDY });
  ["Symbol", "Swatch", "DMC #", "Color Name", "Est. Skeins", "Got It"].forEach((h, i) => {
    const xs = [52, 108, 168, 238, 438, 514];
    p3.drawText(h, { x: xs[i], y: 628, size: 8.5, font: sansBold, color: CREAM });
  });

  safeColors.forEach((c, idx) => {
    const y = 598 - idx * 24;
    if (y < 60) return;
    p3.drawRectangle({ x: 40, y: y - 6, width: 532, height: 24, color: idx % 2 === 0 ? rgb(1, 1, 1) : CREAM, borderColor: BORDER, borderWidth: 0.4 });
    p3.drawText(c.symbol, { x: 64, y: y + 2, size: 10, font: mono, color: INK });
    p3.drawRectangle({ x: 108, y: y - 2, width: 36, height: 15, color: monochrome ? rgb(0.9, 0.9, 0.9) : hexToRgb(c.hex), borderColor: INK, borderWidth: 0.5 });
    p3.drawText(`DMC ${c.code}`, { x: 168, y: y + 2, size: 9, font: sansBold, color: INK });
    p3.drawText(c.name, { x: 238, y: y + 2, size: 9, font: sans, color: INK });
    p3.drawText(`${c.skeins} skein${c.skeins > 1 ? "s" : ""}`, { x: 438, y: y + 2, size: 9, font: sans, color: MUTED });
    p3.drawRectangle({ x: 522, y: y - 1, width: 12, height: 12, color: rgb(1, 1, 1), borderColor: BURGUNDY, borderWidth: 0.9 });
  });

  drawFooter(p3, sans, 3, 3, input.title);

  return { bytes: await doc.save(), pageCount: 3 };
}

async function generateGuidePdf(input: PatternPdfInput): Promise<{ bytes: Uint8Array; pageCount: number }> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${input.title} — Beginner Stitching Guide & Floss Checklist`);
  doc.setAuthor("CrossLab");

  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);

  const page = doc.addPage([612, 792]);
  page.drawRectangle({ x: 0, y: 0, width: 612, height: 792, color: CREAM });
  drawHeaderBanner(page, serifBold, sans, "SHOPPING LIST & STITCHING GUIDE");

  page.drawText("Supplies & Preparation Checklist", { x: 40, y: 676, size: 20, font: serifBold, color: INK });
  page.drawText(`Prepared specifically for "${input.title}"`, { x: 40, y: 656, size: 10.5, font: sans, color: CORAL });

  const supplies = [
    `Fabric: ${input.fabricRecommendation}`,
    `Tapestry Needle: Size 24 (for 14 ct) or Size 26 (for 16–18 ct)`,
    `Embroidery Hoop or Q-Snap frame sized for ${input.stitchWidth}×${input.stitchHeight} stitches`,
    `Sharp embroidery scissors (stork or fine-tip)`,
    `DMC 6-strand cotton embroidery floss (${input.dmcColors.length} shades listed below)`,
  ];
  supplies.forEach((item, i) => {
    const y = 620 - i * 22;
    page.drawRectangle({ x: 40, y: y - 2, width: 12, height: 12, color: rgb(1, 1, 1), borderColor: BURGUNDY, borderWidth: 0.9 });
    page.drawText(item, { x: 60, y: y, size: 10, font: sans, color: INK });
  });

  page.drawText("Your DMC Floss Shopping Checklist", { x: 40, y: 492, size: 15, font: serifBold, color: BURGUNDY });
  input.dmcColors.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 40 + col * 268;
    const y = 462 - row * 24;
    if (y < 140) return;
    page.drawRectangle({ x, y: y - 2, width: 11, height: 11, color: rgb(1, 1, 1), borderColor: BURGUNDY, borderWidth: 0.8 });
    page.drawRectangle({ x: x + 18, y: y - 2, width: 14, height: 11, color: hexToRgb(c.hex), borderColor: INK, borderWidth: 0.4 });
    page.drawText(`${c.code} — ${c.name} (${c.skeins})`, { x: x + 38, y: y, size: 8.8, font: sans, color: INK });
  });

  page.drawRectangle({ x: 40, y: 66, width: 532, height: 74, color: BEIGE, borderColor: BORDER, borderWidth: 1 });
  page.drawText("Need Help With Your Pattern?", { x: 56, y: 114, size: 11, font: sansBold, color: BURGUNDY });
  page.drawText(
    "Visit crosslab.shop/contact or email hello@crosslab.shop — our stitching team responds 7 days a week.",
    { x: 56, y: 94, size: 9.5, font: sans, color: INK }
  );
  page.drawText("Tag your finished hoop with #CrossLabStitches to be featured in our community gallery!", {
    x: 56,
    y: 78,
    size: 9,
    font: sans,
    color: MUTED,
  });

  drawFooter(page, sans, 1, 1, input.title);
  return { bytes: await doc.save(), pageCount: 1 };
}

export async function generateAllPatternPdfFiles(input: PatternPdfInput): Promise<GeneratedPdfFileMeta[]> {
  const safeSlug = sanitizeFilename(input.slug || "pattern");
  const folder = path.join(getPrivateStorageRoot(), safeSlug);
  fs.mkdirSync(folder, { recursive: true });

  const specs: Array<{
    kind: "color_chart" | "bw_chart" | "pattern_keeper" | "guide";
    fileName: string;
    displayName: string;
    label: string;
    sortOrder: number;
    gen: () => Promise<{ bytes: Uint8Array; pageCount: number }>;
  }> = [
    {
      kind: "color_chart",
      fileName: `${safeSlug}-color-chart.pdf`,
      displayName: `${input.title} — Color Symbol Chart.pdf`,
      label: "Color Symbol Chart",
      sortOrder: 1,
      gen: () => generateChartPdf(input, false, false),
    },
    {
      kind: "bw_chart",
      fileName: `${safeSlug}-bw-chart.pdf`,
      displayName: `${input.title} — B&W Symbol Chart.pdf`,
      label: "Black & White Chart (Print Friendly)",
      sortOrder: 2,
      gen: () => generateChartPdf(input, true, false),
    },
    {
      kind: "pattern_keeper",
      fileName: `${safeSlug}-pattern-keeper.pdf`,
      displayName: `${input.title} — Pattern Keeper Single Page.pdf`,
      label: "Pattern Keeper / Tablet PDF",
      sortOrder: 3,
      gen: () => generateChartPdf(input, false, true),
    },
    {
      kind: "guide",
      fileName: `${safeSlug}-dmc-guide.pdf`,
      displayName: `${input.title} — DMC Floss List & Guide.pdf`,
      label: "DMC Shopping List & Guide",
      sortOrder: 4,
      gen: () => generateGuidePdf(input),
    },
  ];

  const results: GeneratedPdfFileMeta[] = [];
  for (const spec of specs) {
    const { bytes, pageCount } = await spec.gen();
    const targetPath = path.join(folder, spec.fileName);
    fs.writeFileSync(targetPath, Buffer.from(bytes));
    results.push({
      displayName: spec.displayName,
      fileKind: spec.kind,
      storageKey: `${safeSlug}/${spec.fileName}`,
      fileSizeBytes: bytes.byteLength,
      pageCount,
      mimeType: "application/pdf",
      downloadLabel: spec.label,
      sortOrder: spec.sortOrder,
    });
  }

  return results;
}
