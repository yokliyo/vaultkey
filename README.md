# VaultKey

A password generator that stores nothing. You type a master key and a text for each site (for example `example.com alice`), and it calculates the password. The same inputs always give the same password, so there is no vault to steal, sync or back up.

It is a single web page. Everything runs in your browser and nothing is sent anywhere.

- v2 (current): https://vaultky.vercel.app
- v1 (kept online for existing passwords): https://yokliyo.github.io/vaultkey/

**Current version: v2.** The version is shown next to the title on the first screen. v2 gives different passwords from v1 for the same inputs.

## How it calculates a password

1. **Slow step.** PBKDF2-HMAC-SHA256 with 600,000 iterations turns `masterKey::text` into a 64-byte seed. Its salt is a fixed public label plus the length of the text, the length of the master key, the password length and the selected character types.
2. **Byte stream.** `HMAC-SHA256(seed, 0)`, `HMAC-SHA256(seed, 1)`, and so on give as many bytes as needed.
3. **Characters.** Each byte picks one character from the selected types. Bytes that would favour some characters over others are skipped.
4. **Check.** If the finished candidate has at least one character of every selected type, it is the password. If not, it is thrown away whole and the next one is read from the stream.

There are 88 possible characters: 26 lowercase, 26 uppercase, 10 digits and the 26 symbols `!@#$%^&*()-_=+[]{}|;:,.<>?`. The page allows lengths from 8 to 40.

## What was wrong in v1

v1 promised at least one character of every selected type, and sometimes broke that promise. When a type was missing, it overwrote one position with a character of that type. That position could hold the only character of another type, or an earlier fix, and v1 never checked again.

With 8 characters and all four types, about 2.7% of v1 passwords miss a type. With 16 characters it is about 0.04%. For example, master key `correct horse battery staple` with text `example.com user6` and length 8 gives `th2?u004`, which has no uppercase letter.

Two smaller things were also wrong:

- The information panel said 94 possible characters. The code always had 88. v2 keeps the 88 and corrects the panel. The six ASCII characters left out are `` " ' / \ ` ~ ``.
- A longer v1 password usually started with the shorter one for the same site. In v2, changing the length gives an unrelated password.

## Why v2 keeps the promise

- **It is always kept.** v2 never edits a candidate. The only line that returns a password runs after the check for every type has passed.
- **It adds no bias.** Before the check, every candidate is equally likely. Discarding the invalid ones leaves the valid ones equally likely. This assumes HMAC-SHA256 output looks random, which is the standard assumption.
- **It finishes.** At length 8 with all four types, almost half of the candidates are valid. The code stops with an error after 10,000 failed candidates, which has a probability below 1 in 10^300. It never returns an invalid password.
- **Impossible requests are refused.** Fewer characters than selected types gives an error.

## Limits

- **If you forget the master key, there is no recovery.** Nobody can reset it. Keep recovery options active on each account.
- **If someone gets your master key, they can calculate all your passwords.** You need a new master key and a new password on every site.
- **A stolen password can be used to guess a weak master key.** PBKDF2 makes each guess slower, but it does not save a short or common key. The salt is public and not random.
- You must remember the exact text, length and character types for each site. Capital letters and spaces count.
- To change one password, you have to change its text (for example, add `2`) and remember that you did.
- It cannot protect you from malware on your device or from a fake copy of the page.
- It has not had a professional security audit.

## Getting an old v1 password

The v1 code is tagged `v-yale-2026-11` and the v1 page is tagged `v-yale-2026-11-site`. Save that page and open it in a browser; it works offline:

```
git show v-yale-2026-11-site:index.html > vaultkey-v1.html
```

## Tests

```
npm test
```

It needs Node 22.18 or newer, installs nothing, and takes about a minute. It confirms that the v1 used in the tests matches the original code, counts broken promises in v1 and v2, and checks v2 in every length up to 40 and every combination of types.

## Build

```
npm ci
npm run build
```

The result is one file: `dist/index.html`.

## Use of AI

VaultKey was developed with AI help. The owner chose the idea and design: storing nothing, a master key plus a text, and the length and type options. AI wrote much of the code, including the faulty v1 step. AI also found the v1 bug and wrote the v2 fix, the tests and this README.
