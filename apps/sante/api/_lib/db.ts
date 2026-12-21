import { neon } from '@neondatabase/serverless';

type SqlRow = Record<string, any>;
type SqlTag = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<SqlRow[]>;

let cachedSql: SqlTag | undefined;

export function getSql(): SqlTag {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL não configurada no ambiente do servidor.');
  }

  cachedSql ??= neon(connectionString) as unknown as SqlTag;
  return cachedSql;
}
