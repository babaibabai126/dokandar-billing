/**
 * Creates the database tables before `next build` runs (used on Vercel).
 *  - postgres DATABASE_URL -> `prisma db push` creates/updates tables on the
 *    hosted database (Neon etc.) so the app works right after deploy.
 *  - no DATABASE_URL -> fails with a clear, actionable message.
 */
const { execSync } = require("child_process");

const url = process.env.DATABASE_URL || "";

if (/^postgres(ql)?:\/\//i.test(url)) {
  console.log("prisma: pushing schema to PostgreSQL database...");
  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
} else {
  console.error("");
  console.error("==============================================================");
  console.error("  DATABASE_URL নেই! Vercel-এ এই অ্যাপ চলাতে হলে একটা ডেটাবেস লাগবে:");
  console.error("  1. Vercel dashboard -> আপনার project -> Storage");
  console.error("  2. Create Database -> Neon Postgres (Free) -> Connect");
  console.error("  3. এরপর Redeploy করুন");
  console.error("");
  console.error("  No DATABASE_URL found. Add a Neon Postgres database from");
  console.error("  the Vercel Storage tab (free), then redeploy.");
  console.error("==============================================================");
  console.error("");
  process.exit(1);
}
