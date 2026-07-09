# 🗄️ packages/database — Shared Prisma Schema & Client

This package houses the centralized database schema and shares the Prisma Client instance across applications in the monorepo.

---

## 🚀 Commands

Generate the Prisma client:
```bash
npm run db:generate --workspace=@repo/database
```

Create a new migration and apply it to the database:
```bash
npm run db:migrate --workspace=@repo/database
```
