export interface AidaDimensions {
  count: 14 | 16 | 18;
  widthInches: number;
  heightInches: number;
  widthCm: number;
  heightCm: number;
  cutWidthInches: number;
  cutHeightInches: number;
  cutWidthCm: number;
  cutHeightCm: number;
  recommendedHoop: string;
  strands: string;
}

export function calculateAidaSize(
  stitchWidth: number,
  stitchHeight: number,
  count: 14 | 16 | 18,
  marginInches = 2
): AidaDimensions {
  const widthInches = +(stitchWidth / count).toFixed(2);
  const heightInches = +(stitchHeight / count).toFixed(2);
  const widthCm = +(widthInches * 2.54).toFixed(1);
  const heightCm = +(heightInches * 2.54).toFixed(1);
  const cutWidthInches = Math.ceil(widthInches + marginInches * 2);
  const cutHeightInches = Math.ceil(heightInches + marginInches * 2);
  const cutWidthCm = Math.ceil(cutWidthInches * 2.54);
  const cutHeightCm = Math.ceil(cutHeightInches * 2.54);
  const maxDim = Math.max(widthInches, heightInches);

  let recommendedHoop = '6" hoop';
  if (maxDim > 9) recommendedHoop = '12" hoop or Q-Snap';
  else if (maxDim > 7.2) recommendedHoop = '10" hoop';
  else if (maxDim > 5.5) recommendedHoop = '8" hoop';
  else if (maxDim > 4) recommendedHoop = '7" hoop';

  return {
    count,
    widthInches,
    heightInches,
    widthCm,
    heightCm,
    cutWidthInches,
    cutHeightInches,
    cutWidthCm,
    cutHeightCm,
    recommendedHoop,
    strands: count === 18 ? "2 strands (or 1 for delicate coverage)" : "2 strands of DMC floss",
  };
}

export function getAllAidaSizes(stitchWidth: number, stitchHeight: number): AidaDimensions[] {
  return [14, 16, 18].map((count) => calculateAidaSize(stitchWidth, stitchHeight, count as 14 | 16 | 18));
}
