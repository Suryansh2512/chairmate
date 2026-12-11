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
  experimental: {
    // onnxruntime-node (used by the CLIP model) ships a 343 MB CUDA library.
    // Vercel functions have no GPU, and the file alone would push the upload
    // function past the 250 MB size limit.
    outputFileTracingExcludes: {
      '*': [
        'node_modules/onnxruntime-node/bin/**/libonnxruntime_providers_cuda.so',
        'node_modules/onnxruntime-node/bin/**/libonnxruntime_providers_tensorrt.so',
      ],
    },
  },
}

module.exports = nextConfig
