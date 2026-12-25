import type { PoolClient } from "pg";

/**
 * Brings the database in line with src/db/schema.ts. Safe to run on every cold start:
 *  - tables from an older, incompatible app version (uuid ids) are RENAMED to <name>_legacy
 *    (never dropped), then the correct tables are created;
 *  - everything else is CREATE ... IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.
 */
const LEGACY_CHECK = ["orders", "customers", "menu_items", "delivery_zones", "categories"];

const CREATE: string[] = [
  `CREATE TABLE IF NOT EXISTS categories (id text PRIMARY KEY, name_ar text NOT NULL, name_en text NOT NULL, sort_order integer NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS delivery_zones (id text PRIMARY KEY, name_ar text NOT NULL, name_en text NOT NULL, fee real NOT NULL, estimated_minutes integer NOT NULL DEFAULT 30, sort_order integer NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS menu_items (id text PRIMARY KEY, category_id text NOT NULL REFERENCES categories(id), name_ar text NOT NULL, name_en text NOT NULL, description_ar text, description_en text, price real NOT NULL, image_url text, badge text, sort_order integer NOT NULL DEFAULT 0, is_available integer NOT NULL DEFAULT 1, sizes text)`,
  `CREATE INDEX IF NOT EXISTS category_idx ON menu_items (category_id)`,
  `CREATE TABLE IF NOT EXISTS customers (id serial PRIMARY KEY, code text NOT NULL UNIQUE, full_name text, name text, primary_phone text, phone text, primary_address text, address text, notes text, total_orders integer NOT NULL DEFAULT 0, total_spent real NOT NULL DEFAULT 0, loyalty_points integer NOT NULL DEFAULT 0, discount_percent integer NOT NULL DEFAULT 0, created_at timestamp DEFAULT now(), updated_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, order_number text NOT NULL UNIQUE, customer_phone text NOT NULL, customer_name text NOT NULL, address text NOT NULL, zone_id text REFERENCES delivery_zones(id), subtotal real NOT NULL, delivery_fee real NOT NULL, total_amount real NOT NULL, status text NOT NULL DEFAULT 'pending', notes text, created_at timestamp DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS order_lines (id serial PRIMARY KEY, order_id integer NOT NULL REFERENCES orders(id) ON DELETE CASCADE, item_id text, name_ar text NOT NULL, price real NOT NULL, quantity integer NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL)`,
  `DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'settings' AND column_name = 'updated_at') THEN ALTER TABLE settings ALTER COLUMN updated_at DROP NOT NULL; ALTER TABLE settings ALTER COLUMN updated_at SET DEFAULT now(); END IF; END $$`,
];

const ALTERS: string[] = [
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS idempotency_key text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_uq ON orders (idempotency_key) WHERE idempotency_key IS NOT NULL`,
  `ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category_id text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description_ar text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description_en text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS badge text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_available integer NOT NULL DEFAULT 1`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sizes text`,
  `ALTER TABLE delivery_zones ADD COLUMN IF NOT EXISTS estimated_minutes integer NOT NULL DEFAULT 30`,
  `ALTER TABLE delivery_zones ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS code text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS full_name text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS name text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS primary_phone text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS phone text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS primary_address text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS address text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS notes text`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS total_orders integer NOT NULL DEFAULT 0`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS total_spent real NOT NULL DEFAULT 0`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS loyalty_points integer NOT NULL DEFAULT 0`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS discount_percent integer NOT NULL DEFAULT 0`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT now()`,
  `ALTER TABLE customers ADD COLUMN IF NOT EXISTS updated_at timestamp DEFAULT now()`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_phone text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_name text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS address text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS zone_id text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal real NOT NULL DEFAULT 0`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee real NOT NULL DEFAULT 0`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS total_amount real NOT NULL DEFAULT 0`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'pending'`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS created_at timestamp DEFAULT now()`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_type text NOT NULL DEFAULT 'delivery'`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash'`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS handled_by text`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount real NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS orders_customer_phone_idx ON orders (customer_phone)`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS order_id integer`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS item_id text`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT ''`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS price real NOT NULL DEFAULT 0`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_used integer NOT NULL DEFAULT 0`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS points_discount real NOT NULL DEFAULT 0`,
  `CREATE INDEX IF NOT EXISTS customers_phone_idx ON customers (phone)`,
  `CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at)`,
  `CREATE INDEX IF NOT EXISTS order_lines_order_id_idx ON order_lines (order_id)`,
  `CREATE TABLE IF NOT EXISTS audit_log (id serial PRIMARY KEY, at timestamp NOT NULL DEFAULT now(), actor text NOT NULL, action text NOT NULL, detail text NOT NULL DEFAULT '')`,
  `CREATE TABLE IF NOT EXISTS push_subs (id text PRIMARY KEY, account text NOT NULL, print text NOT NULL, endpoint text NOT NULL, p256dh text NOT NULL, auth text NOT NULL, device text NOT NULL DEFAULT '', created_at timestamp NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS push_keys (id text PRIMARY KEY, public_key text NOT NULL, private_jwk text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_hits (ip text PRIMARY KEY, fails integer NOT NULL DEFAULT 0, reset_at timestamptz NOT NULL)`,
];

/** Bump whenever CREATE/ALTERS change: a database already at this version skips all of the statements above. */
export const SCHEMA_VERSION = "2026-12-26.1";
const VERSION_KEY = "__schema_version";

export async function runEnsure(connect: () => Promise<PoolClient>): Promise<void> {
  const client = await connect();
  try {
    // one tiny read instead of ~65 schema statements (and their table locks) on every server start
    try {
      const r = await client.query("SELECT value FROM settings WHERE key = $1", [VERSION_KEY]);
      if (r.rows[0]?.value === SCHEMA_VERSION) return;
    } catch {
      /* no settings table yet → full run below */
    }
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(7771001)");

    for (const t of LEGACY_CHECK) {
      const r = await client.query(
        `SELECT data_type FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = $1 AND column_name = 'id'`,
        [t],
      );
      if (r.rows[0]?.data_type === "uuid") {
        const taken = await client.query(`SELECT to_regclass($1) AS r`, [`${t}_legacy`]);
        const target = taken.rows[0]?.r ? `${t}_legacy_${Date.now()}` : `${t}_legacy`;
        await client.query(`ALTER TABLE ${t} RENAME TO ${target}`);
        console.warn(`[db] renamed incompatible table ${t} -> ${target}`);
      }
    }

    for (const sql of CREATE) await client.query(sql);
    for (const sql of ALTERS) await client.query(sql);
    await client.query(
      "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value",
      [VERSION_KEY, SCHEMA_VERSION],
    );
    await client.query("COMMIT");
  } catch (e) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    client.release();
  }
}
