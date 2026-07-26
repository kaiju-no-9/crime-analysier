const fs = require("fs");
const { Pool } = require("pg");

async function main() {
  const sql = fs.readFileSync("packages/db/prisma/migrations/init.sql", "utf8");
  const pool = new Pool({
    connectionString: "postgresql://neondb_owner:npg_oTpjlChgYs72@ep-young-base-azcm1dv9-pooler.c-3.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
  });

  console.log("Connecting to Neon database...");
  await pool.query("SELECT 1");
  console.log("Connected! Applying init.sql schema to Neon...");
  await pool.query(sql);
  console.log("🎉 SUCCESS: Neon Database Schema Deployed!");
  await pool.end();
}

main().catch(err => {
  console.error("❌ Schema Deployment Error:", err);
  process.exit(1);
});
