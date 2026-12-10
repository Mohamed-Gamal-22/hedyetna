import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import path from "node:path";

const file = path.join(process.cwd(), "data", "hadeyetna.sqlite");
if (existsSync(file)) {
  const database = new DatabaseSync(file);
  database.exec("DELETE FROM products;");
  database.close();
}
