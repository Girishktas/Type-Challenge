const basePath = process.env.NEXT_BASE_PATH || '';

export default {
  reactStrictMode: true,
  experimental: {
    esmExternals: true,
  },
  output: 'export',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  ...(basePath ? { basePath } : {}),
};
