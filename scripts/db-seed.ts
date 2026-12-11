import { closeDb, query } from "../src/lib/db/client";
import { validatePasswordStrength } from "../src/lib/auth/password";
import { createUser, normalizeUsername, validateUsername } from "../src/lib/auth/users";
import { loadEnv } from "./env";
import { migrate } from "./db-migrate";

async function main() {
  loadEnv();
  const email = normalizeUsername(process.env.ADMIN_EMAIL ?? "");
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env, then run this again.");
  
  const invalid = validateUsername(email);
  if (invalid) throw new Error(`ADMIN_EMAIL: ${invalid}`);

  await migrate();

  const [existing] = await query("SELECT szUserId FROM ms_user WHERE szUsername = ?", [email]);
  if (existing) {
    console.log(`${email} already exists — nothing changed. To reset its password: npm run admin:set -- ${email} <password>`);
    return;
  }
  await createUser(email, password);
  console.log(`✔ admin login created: ${email}`);
  
  const weak = validatePasswordStrength(password);
  if (weak) console.warn(`⚠ ADMIN_PASSWORD is weak (${weak}) — change it from the dashboard's Account page.`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeDb);
