/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb',
    },
  },
  outputFileTracingRoot: require('path').resolve(__dirname, '../..'),
  turbopack: {
    root: require('path').resolve(__dirname, '../..'),
  },
  async redirects() {
    return [
      { source: '/lister/connectors/dashboard', destination: '/about/connectors/dashboard', permanent: true },
      { source: '/lister/connectors/signup', destination: '/about/connectors/signup', permanent: true },
      { source: '/lister/connectors/signin', destination: '/about/connectors/signin', permanent: true },
      { source: '/lister/connectors', destination: '/about/connectors', permanent: true },
      { source: '/lister/setup', destination: '/seller/setup', permanent: true },
      { source: '/lister/create-listing', destination: '/seller/setup', permanent: true },
      { source: '/lister', destination: '/seller', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/favicon-v2.ico',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/favicon-v2.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/apple-icon.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/icon.png',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }],
      },
      {
        source: '/manifest.webmanifest',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }, { key: 'Content-Type', value: 'application/manifest+json' }],
      },
      {
        source: '/sw.js',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }, { key: 'Service-Worker-Allowed', value: '/' }],
      },
      {
        source: '/icons/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
    ];
  },
}

module.exports = nextConfig