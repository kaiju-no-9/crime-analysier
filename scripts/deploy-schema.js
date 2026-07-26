import fs from "fs";
import pg from "pg";
const Client = pg.Client || pg.default.Client;

async function main() {
  const sql = fs.readFileSync("packages/db/prisma/migrations/init.sql", "utf8");
  const client = new Client({
    connectionString: "postgresql://neondb_owner:npg_oTpjlChgYs72@ep-young-base-azcm1dv9-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
  });

  console.log("Connecting to Neon database...");
  await client.connect();
  console.log("Applying init.sql schema...");
  await client.query(sql);
  console.log("🎉 SUCCESS: Neon Database Schema Deployed!");
  await client.end();
}

main().catch(err => {
  console.error("❌ Schema Deployment Error:", err);
  process.exit(1);
});
