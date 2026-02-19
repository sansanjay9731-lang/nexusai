import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Use 'standalone' in Docker/CI (set via NEXT_OUTPUT env var)
  output: process.env.NEXT_OUTPUT === 'standalone' ? 'standalone' : undefined,
};

export default nextConfig;
