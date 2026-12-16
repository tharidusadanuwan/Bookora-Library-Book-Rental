import bcrypt from "bcrypt";

import { env } from "../config/env.js";

const MAX_PASSWORD_BYTES = 72;

export function validatePasswordPolicy(plain: string): void {
  if (typeof plain !== "string" || plain.length < 8) {
    throw new Error("Password must be at least 8 characters");
  }
  if (Buffer.byteLength(plain, "utf8") > MAX_PASSWORD_BYTES) {
    throw new Error("Password exceeds the 72-byte limit");
  }
}

export async function hashPassword(plain: string): Promise<string> {
  validatePasswordPolicy(plain);
  return bcrypt.hash(plain, env.BCRYPT_SALT_ROUNDS);
}

export async function comparePassword(
  plain: string,
  hash: string,
): Promise<boolean> {
  if (typeof plain !== "string" || typeof hash !== "string" || !hash) {
    return false;
  }
  if (Buffer.byteLength(plain, "utf8") > MAX_PASSWORD_BYTES) {
    return false;
  }
  return bcrypt.compare(plain, hash);
}
