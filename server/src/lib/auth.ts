import { usersTable } from "../db/schema";
import db from "../db";
import { eq } from "drizzle-orm";

export interface AuthTokenPayload {
  userId: number;
}

/**
 * Hash a password using Bun's built-in crypto
 */
export async function hashPassword(password: string): Promise<string> {
  return await Bun.password.hash(password);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await Bun.password.verify(password, hash);
}

/**
 * Get user by ID
 */
export async function getUserById(userId: number): Promise<typeof usersTable.$inferSelect | null> {
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.id, userId) });
  return user ?? null;
}

/**
 * Get user by API key (hashed lookup)
 */
export async function getUserByApiKey(apiKeyHash: string): Promise<typeof usersTable.$inferSelect | null> {
  const user = await db.query.usersTable.findFirst({ where: eq(usersTable.apiKey, apiKeyHash) });
  return user ?? null;
}

/**
 * Generate a new secure API key with prefix
 */
export function generateSecureApiKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const token = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `mk_${token}`;
}

/**
 * Hash an API key using SHA-256 hex digest for fast, secure database lookups
 */
export function hashApiKey(apiKey: string): string {
  // Equivalent to createHash('sha256').update(apiKey).digest('hex')
  return new Bun.CryptoHasher("sha256").update(apiKey).digest("hex");
}
