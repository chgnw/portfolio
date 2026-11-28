/**
 * Emergency access from the server: creates a login, or resets its password
 * (which signs it out everywhere). Day-to-day, logins are managed on the
 * dashboard's Account page.
 *
 *   npm run admin:set -- <username-or-email> <password>
 */
import { closeDb, query } from "../src/lib/db/client";
import { validatePasswordStrength } from "../src/lib/auth/password";
import { createUser, normalizeUsername, resetPassword, validateUsername } from "../src/lib/auth/users";
import { loadEnv } from "./env";
import { migrate } from "./db-migrate";

async function setLogin(usernameInput: string, password: string) {
  const username = normalizeUsername(usernameInput);
  const problem = validateUsername(username) ?? validatePasswordStrength(password);
  if (problem) throw new Error(problem);
  const [existing] = await query("SELECT szUserId FROM ms_user WHERE szUsername = ?", [username]);
  if (existing) {
    await resetPassword(String(existing.szUserId), password);
    console.log(`✔ password reset for ${username} (signed out everywhere)`);
  } else {
    await createUser(username, password);
    console.log(`✔ login created for ${username}`);
  }
}

loadEnv();
const [username, password] = process.argv.slice(2);
if (!username || !password) {
  console.error("Usage: npm run admin:set -- <username-or-email> <password>");
  process.exit(1);
}
migrate()
  .then(() => setLogin(username, password))
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(closeDb);
