import { Pool, type QueryResultRow } from "pg";
import { DEMO, seed } from "./seed.ts";

// One pool and one set-up run per server, even when Next reloads this file.
const store = globalThis as unknown as { db?: Pool; dbReady?: Promise<void> };
const pool = (store.db ??= new Pool({ host: "/tmp", database: "surepath" }));

async function setUp() {
  await pool.query(
    `create table if not exists profiles(name text primary key, salt text, hash text, data jsonb);
     create table if not exists files(id text primary key, owner text, bytes bytea)`,
  );
  for (const name of DEMO)
    await pool.query(
      "insert into profiles(name, data) values($1, $2) on conflict do nothing",
      [name, seed(name)],
    );
}

export async function query<T extends QueryResultRow>(
  sql: string,
  ...values: unknown[]
) {
  store.dbReady ??= setUp().catch((e) => {
    store.dbReady = undefined; // try again on the next request
    throw e;
  });
  await store.dbReady;
  return (await pool.query<T>(sql, values)).rows;
}
