import argon2 from "argon2";

export const hashPassword = (plain: string) => argon2.hash(plain, { type: argon2.argon2id });

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

// Spend the same time as a real check when the email doesn't exist, so response time doesn't reveal accounts.
let dummyHash: Promise<string> | null = null;
export async function burnVerifyTime(plain: string): Promise<void> {
  dummyHash ??= hashPassword("timing-equalizer-password");
  await verifyPassword(await dummyHash, plain);
}
