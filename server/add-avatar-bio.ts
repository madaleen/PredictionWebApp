import { Database } from "bun:sqlite";

const db = new Database("database.sqlite");
try {
    db.run("ALTER TABLE users ADD COLUMN avatar_url TEXT");
    console.log("Successfully added 'avatar_url' column to 'users' table.");
} catch (e: any) {
    if (e.message.includes("duplicate column name")) {
        console.log("'avatar_url' already exists.");
    } else {
        console.error("Failed to add avatar_url:", e.message);
    }
}

try {
    db.run("ALTER TABLE users ADD COLUMN bio TEXT");
    console.log("Successfully added 'bio' column to 'users' table.");
} catch (e: any) {
    if (e.message.includes("duplicate column name")) {
        console.log("'bio' already exists.");
    } else {
        console.error("Failed to add bio:", e.message);
    }
}
db.close();
