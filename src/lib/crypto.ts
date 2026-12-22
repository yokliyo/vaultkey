/**
 * VaultKey v2: password derivation
 *
 * 1. PBKDF2-HMAC-SHA256 (600,000 iterations) turns master key + text into a seed.
 * 2. HMAC-SHA256(seed, 0), HMAC-SHA256(seed, 1), ... gives an endless,
 *    deterministic stream of bytes.
 * 3. The stream is read as a sequence of candidate passwords. The first
 *    candidate that contains every selected character type is the answer.
 *
 * Why step 3 always keeps the promise: a candidate is never edited, and the only
 * `return` that hands one out sits behind `hasEveryType`. v1 patched characters
 * in place, so one fix could overwrite the only character of another type.
 *
 * Why step 3 adds no bias: every candidate is equally likely, and discarding the
 * invalid ones leaves the valid ones equally likely.
 *
 * Changing ANYTHING here changes every password. Make a v3 instead.
 */

export const VERSION = "v2";

// Public, fixed label. It separates v2 from v1; it is not a secret.
const INTERNAL_SALT = "VaultKey::v2::d3r1v4t10n::2026";

// Safety net against an endless loop. In the worst case allowed (4 characters,
// 4 types) about 7% of candidates are valid, so reaching this has odds below 1e-300.
const MAX_ATTEMPTS = 10_000;

// Character sets: 26 + 26 + 10 + 26 = 88 characters
const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{}|;:,.<>?";

export interface GeneratorOptions {
  text: string;
  masterKey: string;
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeDigits: boolean;
  includeSymbols: boolean;
}

/**
 * Encode a string to Uint8Array using TextEncoder
 */
function encode(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}


/**
 * Derive a cryptographic key using PBKDF2 with SHA-256
 */
async function deriveKey(
  inputMaterial: string,
  salt: string,
  iterations: number = 600_000
): Promise<ArrayBuffer> {
  // Import the input material as a raw key for PBKDF2
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encode(inputMaterial) as BufferSource,
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  // Derive bits using PBKDF2 with SHA-256
  // We derive 512 bits (64 bytes) to have plenty of entropy
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encode(salt) as BufferSource,
      iterations,
      hash: "SHA-256",
    },
    keyMaterial,
    512 // bits
  );

  return derivedBits;
}

/**
 * The character sets the user selected, in a fixed order
 */
function selectedSets(options: Omit<GeneratorOptions, "text" | "masterKey">): string[] {
  const sets: string[] = [];
  if (options.includeLowercase) sets.push(LOWERCASE);
  if (options.includeUppercase) sets.push(UPPERCASE);
  if (options.includeDigits) sets.push(DIGITS);
  if (options.includeSymbols) sets.push(SYMBOLS);

  if (sets.length === 0) {
    throw new Error("At least one character set must be selected");
  }
  // With fewer positions than types the promise is impossible: refuse, don't break it.
  if (!Number.isInteger(options.length) || options.length < sets.length) {
    throw new Error(`Length must be a whole number of at least ${sets.length}`);
  }
  return sets;
}

/**
 * Endless deterministic byte stream: HMAC-SHA256(seed, counter)
 */
async function* byteStream(seed: BufferSource): AsyncGenerator<number> {
  const key = await crypto.subtle.importKey(
    "raw", seed, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  for (let counter = 0; ; counter++) {
    const block = new DataView(new ArrayBuffer(4));
    block.setUint32(0, counter);
    yield* new Uint8Array(await crypto.subtle.sign("HMAC", key, block));
  }
}

function hasEveryType(candidate: string, sets: string[]): boolean {
  return sets.every((set) => [...candidate].some((c) => set.includes(c)));
}

/**
 * Turn a seed into a password. Exported so the tests can run it on many seeds
 * without paying for PBKDF2 each time.
 */
export async function passwordFromSeed(
  seed: BufferSource,
  options: Omit<GeneratorOptions, "text" | "masterKey">
): Promise<string> {
  const sets = selectedSets(options);
  const charset = sets.join("");
  // Skip bytes past the last full multiple of charset.length, so that
  // `byte % charset.length` gives every character the same probability.
  const limit = 256 - (256 % charset.length);

  let candidate = "";
  let attempts = 0;
  for await (const byte of byteStream(seed)) {
    if (byte >= limit) continue;
    candidate += charset[byte % charset.length];
    if (candidate.length < options.length) continue;

    if (hasEveryType(candidate, sets)) return candidate;
    if (++attempts === MAX_ATTEMPTS) break;
    candidate = ""; // discard it whole and read the next one
  }
  throw new Error("Could not generate a valid password");
}

/**
 * Main password generation function
 */
export async function generatePassword(options: GeneratorOptions): Promise<string> {
  const { text, masterKey, length } = options;

  if (!text || !masterKey) {
    throw new Error("Both text and master key are required");
  }
  const sets = selectedSets(options); // validate before the slow step

  // Length and types are part of the salt: changing either gives an unrelated
  // password. In v1, a longer password usually started with the shorter one.
  const types = sets.map((set) => set[0]).join("");
  const salt = `${INTERNAL_SALT}::${text.length}::${masterKey.length}::${length}::${types}`;
  const seed = await deriveKey(`${masterKey}::${text}`, salt);

  return passwordFromSeed(seed, options);
}

/**
 * Upper bound on password entropy in bits (a weak master key lowers it)
 */
export function calculateEntropy(length: number, charsetSize: number): number {
  if (charsetSize <= 0 || length <= 0) return 0;
  return Math.floor(length * Math.log2(charsetSize));
}

/**
 * Get the charset size based on options
 */
export function getCharsetSize(options: {
  includeLowercase: boolean;
  includeUppercase: boolean;
  includeDigits: boolean;
  includeSymbols: boolean;
}): number {
  let size = 0;
  if (options.includeLowercase) size += LOWERCASE.length;
  if (options.includeUppercase) size += UPPERCASE.length;
  if (options.includeDigits) size += DIGITS.length;
  if (options.includeSymbols) size += SYMBOLS.length;
  return size;
}
