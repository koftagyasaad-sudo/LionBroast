import "server-only";
import { pool } from "./index";

/**
 * Idempotent safety net: makes sure every table/column the app reads exists.
 * Only uses CREATE ... IF NOT EXISTS / ADD COLUMN IF NOT EXISTS, so it never
 * changes or removes existing data. Runs once per server instance.
 */
const STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS categories (id text PRIMARY KEY, name_ar text NOT NULL DEFAULT '', name_en text NOT NULL DEFAULT '', sort_order integer NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS menu_items (id text PRIMARY KEY, category_id text, name_ar text NOT NULL DEFAULT '', name_en text NOT NULL DEFAULT '', price real NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS delivery_zones (id text PRIMARY KEY, name_ar text NOT NULL DEFAULT '', name_en text NOT NULL DEFAULT '', fee real NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS customers (id serial PRIMARY KEY, code text)`,
  `CREATE TABLE IF NOT EXISTS orders (id serial PRIMARY KEY, order_number text)`,
  `CREATE TABLE IF NOT EXISTS order_lines (id serial PRIMARY KEY, order_id integer)`,
  `CREATE TABLE IF NOT EXISTS settings (key text PRIMARY KEY, value text NOT NULL DEFAULT '')`,

  `ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS category_id text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description_ar text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS description_en text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS image_url text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS badge text`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0`,
  `ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS is_available integer NOT NULL DEFAULT 1`,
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
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS order_id integer`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS item_id text`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT ''`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS price real NOT NULL DEFAULT 0`,
  `ALTER TABLE order_lines ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1`,
];

let done: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!done) {
    done = (async () => {
      for (const sql of STATEMENTS) {
        try {
          await pool.query(sql);
        } catch (e) {
          console.error("ensureSchema step failed:", sql, e instanceof Error ? e.message : e);
        }
      }
    })();
  }
  return done;
}
