import pg8000.native
import ssl

def main():
    print("Connecting to Neon database...")
    # Neon pooler connection parameters
    # Host: ep-young-base-azcm1dv9-pooler.c-3.ap-southeast-1.aws.neon.tech
    # User: neondb_owner
    # Password: npg_oTpjlChgYs72
    # Database: neondb
    
    ssl_context = ssl.create_default_context()
    
    conn = pg8000.native.Connection(
        user="neondb_owner",
        password="npg_oTpjlChgYs72",
        host="ep-young-base-azcm1dv9-pooler.c-3.ap-southeast-1.aws.neon.tech",
        port=5432,
        database="neondb",
        ssl_context=ssl_context
    )
    
    print("Reading init.sql...")
    with open("packages/db/prisma/migrations/init.sql", "r", encoding="utf-8") as f:
        sql = f.read()

    print("Executing database schema migration on Neon...")
    conn.run(sql)
    print("🎉 SUCCESS: Neon Database Schema Deployed!")
    conn.close()

if __name__ == "__main__":
    main()
