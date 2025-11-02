import type { NextConfig } from "next";

// Derive basePath from environment (set by CI for GitHub Pages)
const derivedBasePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "export",
  images: { unoptimized: true },
  // Use undefined when empty to avoid injecting a stray slash
  basePath: derivedBasePath || undefined,
  assetPrefix: derivedBasePath || undefined,
  trailingSlash: true,
  experimental: {
    turbo: {
      rules: {},
    },
  },
};

export default nextConfig;


