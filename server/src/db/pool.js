import pg from 'pg';

const { Pool } = pg;

// This pool provides short-lived PostgreSQL connections that work locally and in serverless deployments.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false });
