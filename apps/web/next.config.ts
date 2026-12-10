import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mintaai/core", "@mintaai/database", "@mintaai/shared"],
};

export default nextConfig;
