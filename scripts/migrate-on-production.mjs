// Applies pending Prisma migrations during Vercel production builds only.
// Preview builds must not migrate: they may share the production database.
import { execSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const ATTEMPTS = 4;
const RETRY_DELAY_MS = 10_000;

/** Neon's pooled address leaves the migration lock held, and the next build then times out; migrate directly. */
function directUrl(url) {
  return url?.replace(/^([^?]*@[^/?]+?)-pooler\./, "$1.");
}

async function migrate() {
  const env = { ...process.env, DATABASE_URL: directUrl(process.env.DATABASE_URL) };
  for (let attempt = 1; ; attempt += 1) {
    try {
      execSync("npx prisma migrate deploy", { stdio: "inherit", env });
      return;
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
      console.warn(`Migration attempt ${attempt} of ${ATTEMPTS} failed, retrying.`);
      await sleep(RETRY_DELAY_MS);
    }
  }
}

if (process.env.VERCEL_ENV === "production") {
  await migrate();
} else {
  console.log("Skipping prisma migrate deploy (not a Vercel production build).");
}
