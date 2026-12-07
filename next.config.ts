import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    inlineCss: true,
  },
  images: {
    // URLs de imagem são fornecidas pelo catálogo SyncroWay e podem vir de CDN externa.
    // O browser carrega a URL original; não há dependência de domínio Shopify.
    unoptimized: true,
  },
};

export default nextConfig;
