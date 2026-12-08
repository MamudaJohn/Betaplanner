import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["192.168.1.2"],
  experimental: {
    serverActions: {
      // Property photograph and article image uploads can be several MB each;
      // the default 1 MB action body limit would reject legitimate uploads.
      bodySizeLimit: "64mb",
    },
  },
};

export default nextConfig;
