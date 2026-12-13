import type { QueryResultRow } from 'pg';
import { neonSql } from './neon';

// All application queries now run against the Neon-hosted database via the
// shared pool in lib/neon.ts. The previous AWS RDS/IAM-signer connection has
// been removed.
export function sql<T extends QueryResultRow = any>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  return neonSql<T>(strings, ...values);
}
