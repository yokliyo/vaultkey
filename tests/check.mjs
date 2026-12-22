// Run with: npm test   (Node 22.18 or newer; nothing to install)
import { execFileSync } from "node:child_process";
import { createHash, webcrypto } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { generatePassword, getCharsetSize, passwordFromSeed } from "../src/lib/crypto.ts";
import { v1FromSeed, v1Password } from "./v1.mjs";

let failed = false;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail && `  (${detail})`}`);
  if (!ok) failed = true;
}

// Written separately from the app's own check, on purpose.
const TYPES = [
  ["includeLowercase", /[a-z]/], ["includeUppercase", /[A-Z]/],
  ["includeDigits", /[0-9]/], ["includeSymbols", /[^a-zA-Z0-9]/],
];
const options = (mask, length) =>
  ({ length, ...Object.fromEntries(TYPES.map(([key], i) => [key, Boolean(mask & (1 << i))])) });
const keepsPromise = (password, o) =>
  password.length === o.length && TYPES.every(([key, re]) => re.test(password) === o[key]);
const ALL = 15;
const typeCount = (mask) => TYPES.filter((_, i) => mask & (1 << i)).length;
// Reproducible pseudo-random 64-byte seeds, standing in for the PBKDF2 output.
const seed = (label) => createHash("sha512").update(String(label)).digest();

const A = { text: "example.com alice", masterKey: "correct horse battery staple" };
const VECTORS = [ // [inputs, v1 (read from the v1 website), v2]
  [{ ...A, ...options(ALL, 8) }, "%#j7pLyp", "!W|?2.-c"],
  [{ ...A, text: "example.com user6", ...options(ALL, 8) }, "th2?u004", "2|;>#TYs"], // v1 bug: no uppercase
  [{ ...A, ...options(ALL, 16) }, "%#jSpLypF9UmlmnM", "WF?@1Zgbo?ggn,mY"],
  [{ ...A, ...options(ALL, 20) }, "%#jSpLypF9UmlmnMjCj$", "AAG*q;*szRMz1PaJQNQa"],
  [{ ...A, ...options(ALL, 40) }, "%#jSpLypF9UmlmnMjCj$D)Mx_|g4XOD-Jo8{uDQ]", "omBJzTF9_L,]uF+MPprFQSy6SKUuetM8DkU@yS5<"],
  [{ text: "banco ñandú", masterKey: "clave de prueba", ...options(7, 12) }, "GfuYxG6bkN6R", "tZVwRUj67fQm"],
  [{ text: "site-3", masterKey: "k", ...options(4, 8) }, "50102782", "47996666"],
];

console.log("\n1. The v1 used here is the real v1");
check("v1 matches passwords read from the v1 website", VECTORS.every(([o, v1]) => v1Password(o) === v1), `${VECTORS.length} passwords`);
let original;
const dir = mkdtempSync(join(tmpdir(), "vaultkey-"));
try {
  const file = join(dir, "original.ts");
  writeFileSync(file, execFileSync("git", ["show", "v-yale-2026-11:src/lib/crypto.ts"],
    { cwd: import.meta.dirname, stdio: ["ignore", "pipe", "ignore"] }));
  original = await import(pathToFileURL(file));
} catch {
  console.log("SKIP  comparison with the original code: git tag v-yale-2026-11 not found (try: git fetch --tags)");
} finally {
  rmSync(dir, { recursive: true });
}
if (original) {
  let same = 0;
  for (let i = 0; i < 30; i++) {
    const o = { text: `site-${i}`, masterKey: `key-${i * 7}`, ...options((i % 15) + 1, 8 + i) };
    if (await original.generatePassword(o) === v1Password(o)) same++;
  }
  check("v1 matches the original code, full calculation", same === 30, `${same}/30`);

  // Same comparison, many more inputs: swap only PBKDF2 for a fast seed.
  const { deriveBits } = webcrypto.subtle;
  let n = 0, equal = 0;
  try {
    for (let length = 1; length <= 40; length++) for (let mask = 1; mask <= ALL; mask++) for (let i = 0; i < 50; i++) {
      const s = seed(`compare ${length} ${mask} ${i}`);
      crypto.subtle.deriveBits = async () => new Uint8Array(s).buffer;
      const o = options(mask, length);
      n++;
      if (await original.generatePassword({ text: "t", masterKey: "k", ...o }) === v1FromSeed(s, o)) equal++;
    }
  } finally {
    crypto.subtle.deriveBits = deriveBits;
  }
  check("v1 matches the original code, fast seeds", equal === n, `${equal}/${n}`);
}

console.log("\n2. Broken promises with all four types, v1 against v2 (same seeds)");
const N = 100_000;
for (const length of [8, 12, 16]) {
  let bad1 = 0, bad2 = 0;
  const o = options(ALL, length);
  for (let i = 0; i < N; i++) {
    const s = seed(`count ${length} ${i}`);
    if (!keepsPromise(v1FromSeed(s, o), o)) bad1++;
    if (!keepsPromise(await passwordFromSeed(s, o), o)) bad2++;
  }
  console.log(`      length ${String(length).padStart(2)}:  v1 ${bad1} of ${N} (${(100 * bad1 / N).toFixed(2)}%)   v2 ${bad2} of ${N}`);
  check(`v2 never fails at length ${length}`, bad2 === 0);
  if (length === 8) check("this check can see the v1 bug", bad1 > 0);
}

console.log("\n3. v2 in every length and combination");
let n = 0, bad = 0;
for (let length = 1; length <= 40; length++) for (let mask = 1; mask <= ALL; mask++) {
  if (length < typeCount(mask)) continue;
  for (let i = 0; i < 100; i++) {
    const o = options(mask, length);
    n++;
    if (!keepsPromise(await passwordFromSeed(seed(`all ${length} ${mask} ${i}`), o), o)) bad++;
  }
}
check("lengths 1 to 40, all 15 combinations", bad === 0, `${bad} failures in ${n}`);
const rejects = async (o) => passwordFromSeed(seed(0), o).then(() => false, () => true);
let refused = true;
for (let mask = 0; mask <= ALL; mask++) for (let length = 0; length < Math.max(1, typeCount(mask)); length++) {
  refused &&= await rejects(options(mask, length));
}
check("impossible requests are refused (fewer characters than types, or no types)", refused);

console.log("\n4. v2 is deterministic, even and frozen");
check("v2 full calculation gives the recorded passwords",
  (await Promise.all(VECTORS.map(async ([o, , v2]) => await generatePassword(o) === v2))).every(Boolean), `${VECTORS.length} passwords`);
check("88 characters", getCharsetSize(options(ALL, 8)) === 88);
// All characters of one type must be equally frequent (chi-square; limits near p = 1e-6).
const counts = new Map();
for (let i = 0; i < N; i++) for (const c of await passwordFromSeed(seed(`even ${i}`), options(ALL, 8))) counts.set(c, (counts.get(c) ?? 0) + 1);
TYPES.forEach(([key, re], i) => {
  const size = [26, 26, 10, 26][i], max = [73, 73, 45, 73][i];
  const seen = [...counts].filter(([c]) => re.test(c)).map(([, k]) => k);
  const mean = seen.reduce((a, b) => a + b, 0) / size;
  const chi2 = seen.reduce((a, k) => a + (k - mean) ** 2 / mean, 0);
  check(`even use of ${key.slice(7).toLowerCase()}`, seen.length === size && chi2 < max, `chi-square ${chi2.toFixed(1)}, limit ${max}`);
});

console.log(failed ? "\nSOMETHING FAILED" : "\nAll checks passed");
process.exit(failed ? 1 : 0);
