import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // A 5 MB PDF plus multipart headers must fit through Server Actions.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
