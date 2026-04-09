import db from "../db";
import { usersTable } from "../db/schema";
import { eq } from "drizzle-orm";

async function cleanup() {
  console.log("Starting data cleanup...");

  // 1. Fetch all users to check lengths
  const users = await db.select().from(usersTable);
  
  for (const user of users) {
    // Detect faker names (containing many dots or .pkdv8m.) OR too long
    const isFakerName = user.username.includes(".pkdv") || (user.username.match(/\./g) || []).length >= 2;
    
    if (isFakerName || user.username.length > 18) {
      let newName = user.username.split('.')[0] || "user";
      const randomSuffix = Math.floor(Math.random() * 99) + 1;
      
      if (newName.length > 15) newName = newName.substring(0, 15);
      if (newName.length < 3) newName = user.username.substring(0, 12);
      if (!newName) newName = "user";
      
      const finalName = `${newName}${randomSuffix}`;

      try {
        await db.update(usersTable)
          .set({ username: finalName })
          .where(eq(usersTable.id, user.id));
        console.log(`[Success] ID ${user.id}: ${user.username} -> ${finalName}`);
      } catch {
        // Safe fallback for collisions
        const ultraFinal = `${newName}${Math.floor(Math.random() * 999)}`;
        await db.update(usersTable)
          .set({ username: ultraFinal })
          .where(eq(usersTable.id, user.id));
        console.log(`[Collision Fix] ID ${user.id}: ${user.username} -> ${ultraFinal}`);
      }
    }
  }

  // 2. Set admin balance to 0 per user requirement
  await db.update(usersTable)
    .set({ balance: 0 })
    .where(eq(usersTable.role, "admin"));
  console.log("Set all admin balances to $0.00");

  console.log("Cleanup complete!");
  process.exit(0);
}

cleanup().catch(err => {
  console.error("Cleanup failed:", err);
  process.exit(1);
});
