import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  typescript: {
    // Type checks run in CI/IDE; skip during build to allow deployment
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
