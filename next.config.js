/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
      },
    ],
  },
  // Required for Next.js API routes to handle large payloads (base64 images)
  experimental: {
    serverComponentsExternalPackages: [],
  },
}

module.exports = nextConfig
