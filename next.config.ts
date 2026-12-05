import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/': ['./public/cardapio/index.html'],
    '/carrinho': ['./public/cardapio/index.html'],
  },
  serverExternalPackages: ['cloudinary'],
  transpilePackages: ['firebase-admin','jwks-rsa','jose'],
};

export default nextConfig;
