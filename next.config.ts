import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* Hide the Next.js "N" dev-mode badge in the corner (dev only; errors still surface). */
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
