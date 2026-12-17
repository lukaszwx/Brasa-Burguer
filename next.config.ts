import type {NextConfig} from 'next';

if (process.env.VERCEL) throw new Error('A branch laboratorio-seguranca é exclusiva do ambiente local. Deploy bloqueado.');

const csp = [
  "default-src 'self'",
  // O Next.js ainda hidrata com scripts inline; bloquear handlers HTML e origens não autorizadas.
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "script-src-attr 'none'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com",
  "frame-src 'none'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/': ['./public/cardapio/index.html'],
    '/carrinho': ['./public/cardapio/index.html'],
  },
  serverExternalPackages: ['cloudinary'],
  transpilePackages: ['firebase-admin','jwks-rsa','jose'],
  poweredByHeader: false,
  async headers() {
    const protecoes = [
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'X-Frame-Options',value:'DENY'},
      {key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'},
      ...(process.env.NODE_ENV === 'production' ? [{key:'Content-Security-Policy',value:csp}] : []),
    ];
    return [{source:'/:path*',headers:protecoes}];
  },
};

export default nextConfig;
