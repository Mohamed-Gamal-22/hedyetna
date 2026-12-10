import { neon } from "@neondatabase/serverless";
import { DatabaseSync } from "node:sqlite";
import { copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";

export type Product = { id: number; name: string; description: string; image: string; price: number; active: number };
export type Order = {
  id: number; order_number: string; customer_name: string; phone: string; phone2: string; address: string; location: string;
  subtotal: number; delivery_fee: number; total: number; status: string; created_at: string;
  items?: { product_name: string; image: string; quantity: number; unit_price: number }[];
};

const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const sql = databaseUrl ? neon(databaseUrl) : null;
let schemaReady: Promise<void> | null = null;

function ensureRemoteSchema() {
  if (!sql) return Promise.resolve();
  if (!schemaReady) schemaReady = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY, order_number TEXT NOT NULL UNIQUE, customer_name TEXT NOT NULL,
        phone TEXT NOT NULL, phone2 TEXT NOT NULL DEFAULT '', address TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '', subtotal INTEGER NOT NULL, delivery_fee INTEGER NOT NULL,
        total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_name TEXT NOT NULL, image TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL
      )
    `;
  })();
  return schemaReady;
}

const dataDirectory = path.join(process.cwd(), "data");
let local: DatabaseSync | null = null;
function localDb() {
  if (sql) throw new Error("Local database access is disabled when DATABASE_URL is configured.");
  if (!local) {
    mkdirSync(dataDirectory, { recursive: true });
    local = new DatabaseSync(path.join(dataDirectory, "hadeyetna.sqlite"));
    local.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    local.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
        image TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL DEFAULT 319,
        active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT, order_number TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL, phone TEXT NOT NULL, phone2 TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL, location TEXT NOT NULL DEFAULT '', subtotal INTEGER NOT NULL,
        delivery_fee INTEGER NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'new',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        product_name TEXT NOT NULL, image TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price INTEGER NOT NULL
      );
    `);
    const columns = local.prepare("PRAGMA table_info(products)").all() as { name: string }[];
    if (columns.some(column => column.name === "stock")) local.exec("ALTER TABLE products DROP COLUMN stock");
  }
  return local;
}

export const backupDatabase = async (force = false) => {
  if (sql) return;
  const database = localDb();
  const backupDirectory = path.join(dataDirectory, "backups");
  mkdirSync(backupDirectory, { recursive: true });
  database.exec("PRAGMA wal_checkpoint(FULL)");
  const source = path.join(dataDirectory, "hadeyetna.sqlite");
  copyFileSync(source, path.join(backupDirectory, "hadeyetna-latest.sqlite"));
  if (force) copyFileSync(source, path.join(backupDirectory, `hadeyetna-${new Date().toISOString().slice(0, 10)}.sqlite`));
};

export async function getProducts(): Promise<Product[]> {
  if (sql) { await ensureRemoteSchema(); return (await sql`SELECT * FROM products ORDER BY id`) as Product[]; }
  return (localDb().prepare("SELECT * FROM products ORDER BY id").all() as Product[]).map(product => ({ ...product }));
}
export async function getProduct(id: number): Promise<Product | undefined> {
  if (sql) { await ensureRemoteSchema(); return ((await sql`SELECT * FROM products WHERE id = ${id}`) as Product[])[0]; }
  const product = localDb().prepare("SELECT * FROM products WHERE id=?").get(id) as Product | undefined;
  return product ? { ...product } : undefined;
}
export async function saveProduct(product: Omit<Product, "id">, id?: number) {
  if (sql) {
    await ensureRemoteSchema();
    if (id) await sql`UPDATE products SET name=${product.name}, description=${product.description}, image=${product.image}, price=${product.price}, active=${Boolean(product.active)} WHERE id=${id}`;
    else await sql`INSERT INTO products (name,description,image,price,active) VALUES (${product.name},${product.description},${product.image},${product.price},${Boolean(product.active)})`;
    return;
  }
  const database=localDb();
  if (id) database.prepare("UPDATE products SET name=?,description=?,image=?,price=?,active=? WHERE id=?").run(product.name,product.description,product.image,product.price,product.active,id);
  else database.prepare("INSERT INTO products (name,description,image,price,active) VALUES (?,?,?,?,?)").run(product.name,product.description,product.image,product.price,product.active);
  await backupDatabase();
}
export async function deleteProduct(id: number) {
  if (sql) { await ensureRemoteSchema(); await sql`DELETE FROM products WHERE id=${id}`; return { changes: 1 }; }
  const result=localDb().prepare("DELETE FROM products WHERE id=?").run(id);await backupDatabase();return result;
}
export async function listOrders(): Promise<Order[]> {
  if (sql) {
    await ensureRemoteSchema();
    const rows=await sql`SELECT * FROM orders ORDER BY created_at DESC`;
    return (rows as unknown as (Omit<Order,"created_at">&{created_at:string|Date})[]).map(order => ({...order,created_at:order.created_at instanceof Date?order.created_at.toISOString():String(order.created_at)}));
  }
  return (localDb().prepare("SELECT * FROM orders ORDER BY created_at DESC").all() as unknown as Order[]).map(order=>({...order}));
}
export async function listOrdersWithItems() {
  const orders=await listOrders();
  if (sql) {
    const items=await sql`SELECT order_id,product_name,image,quantity,unit_price FROM order_items ORDER BY id`;
    for (const order of orders) order.items=(items as ({order_id:number}&NonNullable<Order["items"]>[number])[]).filter(item=>item.order_id===order.id).map(({product_name,image,quantity,unit_price})=>({product_name,image,quantity,unit_price}));
    return orders;
  }
  const items=(localDb().prepare("SELECT order_id,product_name,image,quantity,unit_price FROM order_items ORDER BY id").all() as ({order_id:number}&NonNullable<Order["items"]>[number])[]);
  for (const order of orders) order.items=items.filter(item=>item.order_id===order.id).map(({product_name,image,quantity,unit_price})=>({product_name,image,quantity,unit_price}));
  return orders;
}
export async function getOrder(id:number):Promise<Order|undefined> {
  if (sql) {
    await ensureRemoteSchema();
    const order=((await sql`SELECT * FROM orders WHERE id=${id}`) as unknown as (Omit<Order,"created_at">&{created_at:string|Date})[])[0];
    if(!order)return undefined;
    const items=await sql`SELECT product_name,image,quantity,unit_price FROM order_items WHERE order_id=${id}`;
    return {...order,created_at:order.created_at instanceof Date?order.created_at.toISOString():String(order.created_at),items:items as unknown as NonNullable<Order["items"]>};
  }
  const database=localDb();
  const order=database.prepare("SELECT * FROM orders WHERE id=?").get(id) as Order|undefined;
  if(!order)return undefined;
  return {...order,items:database.prepare("SELECT product_name,image,quantity,unit_price FROM order_items WHERE order_id=?").all(id) as NonNullable<Order["items"]>};
}
type NewOrder={orderNumber:string;customer:{name:string;phone:string;phone2:string;address:string;location:string};subtotal:number;deliveryFee:number;total:number;items:{productId:number;name:string;image:string;quantity:number;unitPrice:number}[]};
export async function createOrder(order:NewOrder):Promise<number> {
  if(sql) {
    await ensureRemoteSchema();
    const items=JSON.stringify(order.items.map(item=>({product_id:item.productId,product_name:item.name,image:item.image,quantity:item.quantity,unit_price:item.unitPrice})));
    const rows=await sql`
      WITH input_items AS (
        SELECT * FROM jsonb_to_recordset(${items}::jsonb) AS item(product_id integer,product_name text,image text,quantity integer,unit_price integer)
      ), valid_items AS (
        SELECT input_items.* FROM input_items JOIN products ON products.id=input_items.product_id AND products.active=TRUE
      ), new_order AS (
        INSERT INTO orders (order_number,customer_name,phone,phone2,address,location,subtotal,delivery_fee,total)
        SELECT ${order.orderNumber},${order.customer.name},${order.customer.phone},${order.customer.phone2},${order.customer.address},${order.customer.location},${order.subtotal},${order.deliveryFee},${order.total}
        WHERE (SELECT COUNT(*) FROM valid_items)=(SELECT COUNT(*) FROM input_items)
        RETURNING id
      ), added_items AS (
        INSERT INTO order_items (order_id,product_name,image,quantity,unit_price)
        SELECT new_order.id,valid_items.product_name,valid_items.image,valid_items.quantity,valid_items.unit_price
        FROM new_order CROSS JOIN valid_items
        RETURNING order_id
      )
      SELECT id FROM new_order WHERE (SELECT COUNT(*) FROM added_items)=${order.items.length}
    `;
    if(!rows.length)throw new Error("PRODUCT_UNAVAILABLE");
    return Number((rows[0] as {id:number}).id);
  }
  const database=localDb();
  const create=database.prepare("INSERT INTO orders (order_number,customer_name,phone,phone2,address,location,subtotal,delivery_fee,total) VALUES (?,?,?,?,?,?,?,?,?)");
  const addItem=database.prepare("INSERT INTO order_items (order_id,product_name,image,quantity,unit_price) VALUES (?,?,?,?,?)");
  const productExists=database.prepare("SELECT id FROM products WHERE id=? AND active=1");
  database.exec("BEGIN");
  try {
    for(const item of order.items)if(!productExists.get(item.productId))throw new Error("PRODUCT_UNAVAILABLE");
    const result=create.run(order.orderNumber,order.customer.name,order.customer.phone,order.customer.phone2,order.customer.address,order.customer.location,order.subtotal,order.deliveryFee,order.total);
    for(const item of order.items)addItem.run(Number(result.lastInsertRowid),item.name,item.image,item.quantity,item.unitPrice);
    database.exec("COMMIT");await backupDatabase();return Number(result.lastInsertRowid);
  } catch(error) { database.exec("ROLLBACK");throw error; }
}
export const insertOrder=createOrder;
export async function updateOrderStatus(id:number,status:string) {
  if(sql) { await ensureRemoteSchema(); const result=await sql`UPDATE orders SET status=${status},updated_at=NOW() WHERE id=${id} RETURNING id`;return {changes:result.length}; }
  const result=localDb().prepare("UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(status,id);await backupDatabase();return result;
}
export async function getDashboardStats() {
  if(sql) {
    await ensureRemoteSchema();
    const rows=await sql`
      SELECT COUNT(*) AS "totalOrders",
        COUNT(*) FILTER (WHERE status='new') AS "newOrders",
        COUNT(*) FILTER (WHERE status IN ('confirmed','preparing','shipped')) AS "activeOrders",
        COALESCE(SUM(total) FILTER (WHERE status='delivered'),0) AS "deliveredRevenue"
      FROM orders
    `;
    const stats=rows[0] as {totalOrders:number|string;newOrders:number|string;activeOrders:number|string;deliveredRevenue:number|string};
    return {totalOrders:Number(stats.totalOrders),newOrders:Number(stats.newOrders),activeOrders:Number(stats.activeOrders),deliveredRevenue:Number(stats.deliveredRevenue)};
  }
  const stats=localDb().prepare(`SELECT COUNT(*) AS totalOrders,COALESCE(SUM(CASE WHEN status='new' THEN 1 ELSE 0 END),0) AS newOrders,COALESCE(SUM(CASE WHEN status IN ('confirmed','preparing','shipped') THEN 1 ELSE 0 END),0) AS activeOrders,COALESCE(SUM(CASE WHEN status='delivered' THEN total ELSE 0 END),0) AS deliveredRevenue FROM orders`).get() as {totalOrders:number;newOrders:number;activeOrders:number;deliveredRevenue:number};
  return {totalOrders:Number(stats.totalOrders),newOrders:Number(stats.newOrders),activeOrders:Number(stats.activeOrders),deliveredRevenue:Number(stats.deliveredRevenue)};
}
