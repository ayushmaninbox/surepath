import type { NextConfig } from "next";

const config: NextConfig = {
  // These read PDFs with native files and workers, so they stay outside the bundle.
  serverExternalPackages: ["pdf-parse", "pdfkit", "tesseract.js", "pg"],
  experimental: { proxyClientMaxBodySize: "14mb" }, // a 12 MB PDF plus form data
  devIndicators: false,
  poweredByHeader: false,
};
export default config;
