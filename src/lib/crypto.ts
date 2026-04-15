/**
 * Secure Password Derivation Engine
 * 
 * Algorithm overview:
 * 1. Combine user text + master key with an internal salt
 * 2. Use PBKDF2 (Password-Based Key Derivation Function 2) with SHA-256
 *    - 600,000 iterations (OWASP 2023 recommendation)
 *    - This makes brute-force attacks computationally expensive
 * 3. Convert the derived key bytes into a password using character mapping
 * 4. Guarantee character variety (uppercase, lowercase, digits, symbols)
 * 5. Trim to desired length
 * 
 * Security properties:
 * - Deterministic: same inputs always produce the same password
 * - Non-reversible: cannot recover master key or text from the password
 * - Brute-force resistant: 600k PBKDF2 iterations
 * - Standards-based: uses Web Crypto API (SubtleCrypto)
 */

// Internal salt — adds entropy even if user inputs are weak
const INTERNAL_SALT = "VaultKey::v1::d3r1v4t10n::2024";

// Character sets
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
 * Additional SHA-256 hash for extra mixing
 */
async function sha256(data: ArrayBuffer): Promise<ArrayBuffer> {
  return crypto.subtle.digest("SHA-256", data);
}

/**
 * Map derived bytes to password characters deterministically
 */
function bytesToPassword(
  bytes: Uint8Array,
  charset: string,
  length: number
): string {
  const result: string[] = [];
  
  for (let i = 0; i < length; i++) {
    // Use two bytes for better distribution (reduces modulo bias)
    const idx1 = i * 2;
    const idx2 = i * 2 + 1;
    
    // Combine two bytes if available, otherwise use single byte
    const value = idx2 < bytes.length
      ? (bytes[idx1] << 8 | bytes[idx2])
      : bytes[idx1 % bytes.length];
    
    result.push(charset[value % charset.length]);
  }
  
  return result.join("");
}

/**
 * Ensure the password contains at least one character from each required set
 * Uses deterministic replacement based on hash bytes
 */
function enforceCharacterVariety(
  password: string,
  bytes: Uint8Array,
  options: GeneratorOptions
): string {
  const chars = password.split("");
  const requiredSets: { set: string; name: string }[] = [];
  
  if (options.includeLowercase) requiredSets.push({ set: LOWERCASE, name: "lower" });
  if (options.includeUppercase) requiredSets.push({ set: UPPERCASE, name: "upper" });
  if (options.includeDigits) requiredSets.push({ set: DIGITS, name: "digit" });
  if (options.includeSymbols) requiredSets.push({ set: SYMBOLS, name: "symbol" });
  
  if (requiredSets.length === 0) return password;
  
  // Check which character sets are missing
  requiredSets.forEach((req, idx) => {
    const hasChar = chars.some((c) => req.set.includes(c));
    if (!hasChar && chars.length > idx) {
      // Deterministically pick a character from the required set
      // Use bytes from the end of the hash to avoid correlation
      const byteIdx = bytes.length - 1 - idx;
      const charIdx = bytes[byteIdx % bytes.length] % req.set.length;
      // Place at a deterministic position (use unsigned modulo to avoid negative index)
      const rawIdx = byteIdx - requiredSets.length;
      const posIdx = bytes[((rawIdx % bytes.length) + bytes.length) % bytes.length] % chars.length;
      chars[posIdx] = req.set[charIdx];
    }
  });
  
  return chars.join("");
}

/**
 * Main password generation function
 */
export async function generatePassword(options: GeneratorOptions): Promise<string> {
  const { text, masterKey, length, includeUppercase, includeLowercase, includeDigits, includeSymbols } = options;
  
  if (!text || !masterKey) {
    throw new Error("Both text and master key are required");
  }
  
  // Build the character set
  let charset = "";
  if (includeLowercase) charset += LOWERCASE;
  if (includeUppercase) charset += UPPERCASE;
  if (includeDigits) charset += DIGITS;
  if (includeSymbols) charset += SYMBOLS;
  
  if (charset.length === 0) {
    throw new Error("At least one character set must be selected");
  }
  
  // Step 1: Combine inputs with internal salt
  const combinedInput = `${masterKey}::${text}`;
  const salt = `${INTERNAL_SALT}::${text.length}::${masterKey.length}`;
  
  // Step 2: Derive key using PBKDF2 (600k iterations with SHA-256)
  const derivedBits = await deriveKey(combinedInput, salt);
  
  // Step 3: Additional SHA-256 pass for extra mixing
  const hashedBits = await sha256(derivedBits);
  
  // Step 4: If we need more bytes than SHA-256 provides (32 bytes),
  // do additional rounds
  let allBytes = new Uint8Array(hashedBits);
  
  if (length * 2 > allBytes.length) {
    // Concatenate multiple hash rounds
    const rounds = Math.ceil((length * 2) / 32);
    const expanded = new Uint8Array(rounds * 32);
    expanded.set(allBytes, 0);
    
    for (let i = 1; i < rounds; i++) {
      const roundInput = new Uint8Array(allBytes.length + 4);
      roundInput.set(allBytes, 0);
      roundInput[allBytes.length] = i & 0xff;
      roundInput[allBytes.length + 1] = (i >> 8) & 0xff;
      roundInput[allBytes.length + 2] = (i >> 16) & 0xff;
      roundInput[allBytes.length + 3] = (i >> 24) & 0xff;
      
      const roundHash = await sha256(roundInput.buffer);
      expanded.set(new Uint8Array(roundHash), i * 32);
    }
    
    allBytes = expanded;
  }
  
  // Step 5: Map bytes to password characters
  let password = bytesToPassword(allBytes, charset, length);
  
  // Step 6: Enforce character variety
  password = enforceCharacterVariety(password, allBytes, options);
  
  return password;
}

/**
 * Calculate password entropy in bits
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
