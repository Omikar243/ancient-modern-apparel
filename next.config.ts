import type { NextConfig } from "next";

// Keep a premature merge from producing a new unusable production deployment.
if (process.env.VERCEL_ENV === 'production' &&
    (process.env.STOREFRONT_POSTGRES_READY !== 'yes' || !process.env.SUPABASE_DB_URL)) {
  throw new Error('Supabase cutover is not approved/configured; production deployment stopped.');
}

const nextConfig: NextConfig = {
  // Disable turbopack loader in production to avoid build issues
  ...(process.env.NODE_ENV === "development" && {
    turbopack: {
      rules: {
        "*.{jsx,tsx}": {
          loaders: [require.resolve('./src/visual-edits/component-tagger-loader.js')]
        }
      }
    },
  }),
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
      },
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      }
    ]
  },
  // Ensure proper runtime configuration
  // Exclude mobile-app from webpack compilation
  webpack: (config, { isServer }) => {
    config.module = config.module || {};
    config.module.rules = config.module.rules || [];
    config.module.rules.push({
      test: /mobile-app\/.*/,
      use: 'ignore-loader'
    });
    return config;
  },
};

export default nextConfig;