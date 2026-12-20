// Applies pending Prisma migrations during Vercel production builds only.
// Preview builds must not migrate: they may share the production database.
import { execSync } from "node:child_process";

if (process.env.VERCEL_ENV === "production") {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} else {
  console.log("Skipping prisma migrate deploy (not a Vercel production build).");
}
