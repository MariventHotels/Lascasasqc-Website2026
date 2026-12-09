import 'dotenv/config';

const required = ['CLIENT_ORIGIN'];

for (const key of required) {
  if (!process.env[key]) {
    throw new Error(
      `Missing required environment variable: ${key}`
    );
  }
}

const adminSessionHours = Number(
  process.env.ADMIN_SESSION_HOURS ?? 8
);

if (
  !Number.isInteger(adminSessionHours) ||
  adminSessionHours < 1 ||
  adminSessionHours > 24
) {
  throw new Error('Invalid admin session duration.');
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3001),
  clientOrigin: process.env.CLIENT_ORIGIN,

  adminSessionHours,

  adminSessionMaxAge:
    adminSessionHours * 60 * 60 * 1000,

  isProduction:
    process.env.NODE_ENV === 'production',
};