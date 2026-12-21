import { neon } from '@neondatabase/serverless';

let cachedSql: ReturnType<typeof neon> | undefined;

export function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL não configurada no ambiente do servidor.');
  }

  cachedSql ??= neon(connectionString);
  return cachedSql;
}
