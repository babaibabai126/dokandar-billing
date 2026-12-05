/**
 * Picks the right Prisma schema for the environment:
 *  - DATABASE_URL starting with postgres:// or postgresql://  -> PostgreSQL (Vercel/Neon)
 *  - anything else (or unset)                                 -> SQLite (local dev)
 * Writes prisma/schema.prisma from the matching template.
 */
const fs = require("fs");
const path = require("path");

const url = process.env.DATABASE_URL || "";
const usePostgres = /^postgres(ql)?:\/\//i.test(url);
const src = usePostgres ? "schema.postgres.prisma" : "schema.sqlite.prisma";

const prismaDir = path.join(__dirname, "..", "prisma");
const source = path.join(prismaDir, src);
const target = path.join(prismaDir, "schema.prisma");

const content = fs.readFileSync(source, "utf8");

try {
  if (fs.existsSync(target) && fs.readFileSync(target, "utf8") === content) {
    console.log("prisma: schema already matches " + src);
    process.exit(0);
  }
} catch {}

fs.writeFileSync(target, content);
console.log("prisma: schema set to " + src + (usePostgres ? "" : " (local dev)"));
