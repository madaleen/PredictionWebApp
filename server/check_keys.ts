import db from "./src/db";
import { usersTable } from "./src/db/schema";
import { isNotNull } from "drizzle-orm";

async function checkApiKeys() {
  const usersWithKeys = await db.query.usersTable.findMany({
    where: isNotNull(usersTable.apiKey),
    columns: { username: true, apiKey: true }
  });
  
  console.log("Users with API Keys:", JSON.stringify(usersWithKeys, null, 2));
}

checkApiKeys();
