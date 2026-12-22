// Independent reimplementation of the v1 calculation (tag v-yale-2026-11).
// Only for the tests: check.mjs confirms that it matches the original.
import { createHash, pbkdf2Sync } from "node:crypto";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{}|;:,.<>?";
const sha256 = (...parts) => createHash("sha256").update(Buffer.concat(parts)).digest();

export function v1FromSeed(seed, o) {
  const sets = [
    o.includeLowercase && LOWER, o.includeUppercase && UPPER,
    o.includeDigits && DIGITS, o.includeSymbols && SYMBOLS,
  ].filter(Boolean);
  const charset = sets.join("");

  const first = sha256(seed);
  const blocks = [first];
  for (let i = 1; i < Math.ceil((o.length * 2) / 32); i++) {
    blocks.push(sha256(first, Buffer.from([i, 0, 0, 0])));
  }
  const bytes = Buffer.concat(blocks);

  const chars = Array.from({ length: o.length }, (_, i) => charset[bytes.readUInt16BE(i * 2) % charset.length]);

  // THE BUG: each missing type overwrites a position without looking at what was
  // there, and nothing re-checks the types that were already fine.
  sets.forEach((set, i) => {
    if (chars.some((c) => set.includes(c)) || chars.length <= i) return;
    const from = bytes.length - 1 - i;
    chars[bytes[from - sets.length] % chars.length] = set[bytes[from] % set.length];
  });
  return chars.join("");
}

export function v1Password(o) {
  const salt = `VaultKey::v1::d3r1v4t10n::2024::${o.text.length}::${o.masterKey.length}`;
  return v1FromSeed(pbkdf2Sync(`${o.masterKey}::${o.text}`, salt, 600_000, 64, "sha256"), o);
}
