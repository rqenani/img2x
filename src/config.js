import 'dotenv/config';
const num = (v, d) => {
  const n = parseInt(process.env[v]||"",10);
  return Number.isFinite(n) ? n : d;
};
export const cfg = {
  port: num('PORT', 8080),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  adminToken: process.env.ADMIN_TOKEN || 'change-me',

  defaults: {
    format: (process.env.DEFAULT_FORMAT || 'webp').toLowerCase(),
    maxWidth: num('DEFAULT_MAX_WIDTH', 1600),
    quality: num('DEFAULT_QUALITY', 75),
    maxKB: num('DEFAULT_MAX_KB', 200),
  },

  s3: {
    endpoint: process.env.S3_ENDPOINT,
    region: process.env.S3_REGION || 'auto',
    bucket: process.env.S3_BUCKET,
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    publicBaseUrl: process.env.PUBLIC_BASE_URL || null,
  },

  databaseUrl: process.env.DATABASE_URL || '',
  deleteSecret: process.env.DELETE_SECRET || 'dev-secret',
};