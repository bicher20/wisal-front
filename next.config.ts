import type { NextConfig } from 'next';

const mediaUrl = new URL(process.env.NEXT_PUBLIC_MEDIA_URL ?? 'http://localhost:4000/media');

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Navigation instantanée vérifiée sur les pages publiques (export `instant = true`) ; l'espace connecté est rendu côté navigateur
  experimental: { instantInsights: { validationLevel: 'manual-warning' } },
  partialPrefetching: true,
  // Image Docker légère (serveur Node autonome)
  output: 'standalone',
  poweredByHeader: false,
  images: {
    // Développement local uniquement : l'API sert les médias sur localhost
    dangerouslyAllowLocalIP: mediaUrl.hostname === 'localhost',
    remotePatterns: [{ protocol: mediaUrl.protocol.replace(':', '') as 'http' | 'https', hostname: mediaUrl.hostname, port: mediaUrl.port, pathname: `${mediaUrl.pathname}/**` }],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
};

export default nextConfig;
