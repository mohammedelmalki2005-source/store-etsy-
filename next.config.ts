import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite", "pdf-lib"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
