import { migrate } from "drizzle-orm/mysql2/migrator";

import { closeDb, db } from ".";

async function main() {
  await migrate(db(), { migrationsFolder: "drizzle" });
  await closeDb();
  console.log("Migraciones aplicadas.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
