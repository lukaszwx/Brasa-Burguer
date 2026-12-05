import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/': ['./public/cardapio/index.html'],
    '/carrinho': ['./public/cardapio/index.html'],
  },
  serverExternalPackages: ['firebase-admin','cloudinary'],
};

export default nextConfig;
