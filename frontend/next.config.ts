import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false, // the dev-only badge covered the accessibility button
  experimental: { serverActions: { bodySizeLimit: "5mb" } }, // restaurant photos up to 4MB
};

export default nextConfig;
