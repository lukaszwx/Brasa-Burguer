declare namespace Cloudflare {
  interface Env {
    ADMIN_EMAIL_INICIAL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
