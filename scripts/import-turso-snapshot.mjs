// Controlled offline import. Never point this at a live Turso URL or print row data.
import { createClient } from '@libsql/client';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import postgres from 'postgres';

const [snapshot, ...flags] = process.argv.slice(2);
if (!snapshot || !existsSync(snapshot) || flags.some((flag) => flag !== '--commit')
    || (flags.includes('--commit') && process.env.STOREFRONT_IMPORT_APPROVED !== 'yes')) {
  console.error('Usage: node scripts/import-turso-snapshot.mjs /private/snapshot.db [--commit]. Writes require STOREFRONT_IMPORT_APPROVED=yes.');
  process.exit(2);
}

const url = process.env.SUPABASE_DB_URL;
if (!url) throw new Error('Set SUPABASE_DB_URL using the secure server environment.');
const local = ['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname);
const ca = process.env.SUPABASE_DB_CA_CERT?.replace(/\\n/g, '\n');
const pg = postgres(url, { ssl: local ? false : { rejectUnauthorized: true, ...(ca ? { ca } : {}) }, prepare: false, max: 1 });
const sqlite = createClient({ url: pathToFileURL(snapshot).href, intMode: 'bigint' });
const dryRun = !flags.includes('--commit');
const timestamps = {
  user: 'created_at updated_at',
  account: 'created_at updated_at access_token_expires_at refresh_token_expires_at',
  session: 'created_at updated_at expires_at',
  verification: 'created_at updated_at expires_at',
};
const serialTables = new Set(['garments','materials','designs','user_avatars','orders','avatars']);
const tables = {
  user: 'id name email email_verified image created_at updated_at',
  account: 'id account_id provider_id user_id access_token refresh_token id_token access_token_expires_at refresh_token_expires_at scope password created_at updated_at',
  session: 'id expires_at token created_at updated_at ip_address user_agent user_id',
  verification: 'id identifier value expires_at created_at updated_at',
  garments: 'id name type description image_url price category measurements quality_rating history created_at updated_at',
  materials: 'id name origin gsm stretch drape colors texture_url care_instructions artisan_origin created_at updated_at',
  designs: 'id user_id avatar_measurements photo_urls design_data created_at updated_at',
  user_avatars: 'id user_id measurements photos unit_preference updated_at',
  orders: 'id user_id total_price status invoice_no created_at updated_at',
  avatars: 'id user_id measurements photos created_at updated_at',
  avatar_sessions: 'id user_id status capture_views input_image_urls normalized_image_urls mask_urls preview_image_urls result_glb_url result_obj_url result_meta pipeline_version error_code error_message created_at updated_at',
};

const rolledBack = Symbol('verified and rolled back');
let stage = 'connection';
try {
  await pg.begin(async (tx) => {
    // A verified snapshot can only be applied while storefront writers are paused.
    await tx`SET LOCAL lock_timeout = '5s'`;
    for (const [table, fields] of Object.entries(tables)) {
      stage = table;
      const columns = fields.split(' ');
      const dates = (timestamps[table] ?? '').split(' ');
      const rows = (await sqlite.execute(`SELECT ${columns.map((c) => '"' + c + '"').join(',')} FROM "${table}"`)).rows;
      const target = tx('public.' + table);
      await tx`LOCK TABLE ${target} IN SHARE ROW EXCLUSIVE MODE`;
      if (serialTables.has(table)) {
        for (const row of rows) {
          if (Number(row.id) < 1 || Number(row.id) > 2147483647) throw new Error('ID outside destination range');
        }
      }
      for (const row of rows) {
        const record = Object.fromEntries(columns.map((column) => {
          const value = row[column];
          if (value == null) return [column, null];
          if (dates.includes(column)) {
            const date = new Date(Number(value) * 1000);
            if (!Number.isFinite(date.valueOf())) throw new Error('Invalid source date');
            return [column, date];
          }
          if (column === 'email_verified') {
            if (value !== 0n && value !== 1n) throw new Error('Invalid source boolean');
            return [column, value === 1n];
          }
          if (typeof value === 'bigint') {
            if (!Number.isSafeInteger(Number(value))) throw new Error('Unsafe bigint conversion');
            return [column, Number(value)];
          }
          return [column, value];
        }));
        const prior = await tx`SELECT ${tx(columns)} FROM ${target} WHERE id = ${record.id}`;
        if (prior.length) {
          const equal = columns.every((column) => {
            const actual = prior[0][column];
            const expected = record[column];
            return expected instanceof Date ? actual instanceof Date && actual.valueOf() === expected.valueOf()
              : actual === expected;
          });
          if (!equal) throw new Error('Existing destination row differs; reconciliation required');
        } else {
          await tx`INSERT INTO ${target} ${tx(record, columns)}`;
          // Verify conversions as stored, including floating-point precision, not just insert success.
          const [saved] = await tx`SELECT ${tx(columns)} FROM ${target} WHERE id = ${record.id}`;
          if (!saved || !columns.every((column) => record[column] instanceof Date
            ? saved[column] instanceof Date && saved[column].valueOf() === record[column].valueOf()
            : saved[column] === record[column])) throw new Error('Stored row differs from source');
        }
      }
      const [{ count }] = await tx`SELECT count(*)::text AS count FROM ${target}`;
      if (BigInt(count) !== BigInt(rows.length)) throw new Error('Destination has rows absent from the source');
      console.log(`${table}: verified ${rows.length} rows`);
    }
    if (dryRun) throw rolledBack;
    for (const table of serialTables) {
      stage = table + ' sequence';
      // ALTER SEQUENCE RESTART is transactional (setval is not). Never rewind an existing sequence.
      const [{ seq }] = await tx`SELECT pg_get_serial_sequence(${'public.' + table}, 'id') AS seq`;
      if (seq !== 'public.' + table + '_id_seq') throw new Error('Unexpected sequence name');
      const [{ next_id }] = await tx`SELECT (coalesce(max(id),0)::bigint + 1)::text AS next_id FROM ${tx('public.' + table)}`;
      const [{ last_value, is_called }] = await tx`SELECT last_value::text, is_called FROM ${tx(seq)}`;
      const existingNext = BigInt(last_value) + BigInt(is_called);
      const next = BigInt(next_id) > existingNext ? BigInt(next_id) : existingNext;
      if (next > 2147483647n) throw new Error('ID sequence exhausted');
      await tx`ALTER SEQUENCE ${tx(seq)} RESTART WITH ${tx.unsafe(next.toString())}`;
    }
  });
  console.log('Import committed.');
} catch (error) {
  if (error === rolledBack) console.log('Validated; dry run rolled back.');
  else {
    // PostgreSQL and SQLite errors can include private input values; never print them.
    console.error(`Import stopped and rolled back at ${stage}. Inspect schema, types, constraints, or source/target conflicts securely.`);
    process.exitCode = 1;
  }
} finally {
  sqlite.close();
  await pg.end();
}
