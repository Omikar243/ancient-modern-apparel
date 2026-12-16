import 'server-only';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from '@/db/schema';

type StoreDatabase = PostgresJsDatabase<typeof schema>;
let database: StoreDatabase | undefined;

function getDb(): StoreDatabase {
  if (!database) {
    if (process.env.VERCEL && process.env.STOREFRONT_POSTGRES_READY !== 'yes') {
      throw new Error('Storefront database cutover has not been enabled in this deployment.');
    }
    const url = process.env.SUPABASE_DB_URL;
    if (!url) throw new Error('Server database is not configured: set SUPABASE_DB_URL.');

    // Supabase transaction pooling does not support named prepared statements.
    // postgres.js requires TLS unless explicitly opting in for a local-only test.
    const endpoint = new URL(url);
    const ca = process.env.SUPABASE_DB_CA_CERT?.replace(/\\n/g, '\n');
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
    database = drizzle(postgres(url, {
      ssl: local ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
      prepare: false,
      max: 1,
      idle_timeout: 20,
      connect_timeout: 10,
    }), { schema });
  }
  return database;
}

export const db = new Proxy({} as StoreDatabase, {
  get(_, property) {
    const target = getDb();
    const value = Reflect.get(target, property);
    return typeof value === 'function' ? value.bind(target) : value;
  },
});

export type Database = typeof db;
