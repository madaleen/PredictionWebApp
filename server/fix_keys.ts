import { eq } from "drizzle-orm";
import db from "./src/db/index.ts";
import { usersTable } from "./src/db/schema.ts";
import { hashApiKey } from "./src/lib/auth.ts";

const users = await db.query.usersTable.findMany();
for (const u of users) {
  if (!u.apiKey) continue;
  const looksLikeHash = u.apiKey.length === 64 && /^[0-9a-f]+$/.test(u.apiKey);
  if (looksLikeHash) {
    console.log(u.username, "— already hashed, skip");
    continue;
  }
  const hashed = hashApiKey(u.apiKey);
  await db.update(usersTable).set({ apiKey: hashed }).where(eq(usersTable.id, u.id));
  console.log(u.username, "— hashed OK →", `${hashed.slice(0, 16)}...`);
}
console.log("Done");
