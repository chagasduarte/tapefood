import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // permite dois builds ao mesmo tempo na mesma pasta: NEXT_DIST_DIR=.next-front npm run build
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
