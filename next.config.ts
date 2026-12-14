import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Item posts upload up to 5 images x 5MB each through Server Actions.
  experimental: {
    serverActions: { bodySizeLimit: "30mb" },
  },
};

export default nextConfig;
