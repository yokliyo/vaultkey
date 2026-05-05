interface InfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function InfoModal({ isOpen, onClose }: InfoModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />

      <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl sm:p-8">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-600 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-zinc-700">spec</p>
          <div className="space-y-3 font-mono text-xs leading-relaxed text-zinc-600">
            <p><span className="text-zinc-400">KDF</span> PBKDF2-HMAC-SHA256 · 600 000 iter · 512-bit output</p>
            <p><span className="text-zinc-400">input</span> UTF-8(masterKey ∥ "::" ∥ text) → PBKDF2 → SHA-256 → byte[]</p>
            <p><span className="text-zinc-400">salt</span> "VaultKey::v1::d3r1v4t10n::2024" ∥ len(text) ∥ len(key)</p>
            <p><span className="text-zinc-400">mapping</span> (b[2i] &lt;&lt; 8 | b[2i+1]) mod |charset| — two-byte sampling to minimize modulo bias</p>
            <p><span className="text-zinc-400">guarantee</span> post-pass enforces ≥1 char per enabled class via deterministic index substitution</p>
            <p><span className="text-zinc-400">entropy</span> H = L · log₂(|Σ|) bits &nbsp;·&nbsp; L=16, |Σ|=94 → ~104.6 bits</p>
            <p><span className="text-zinc-400">expansion</span> ceil(2L / 32) SHA-256 rounds when output length exceeds hash width</p>
            <p><span className="text-zinc-400">runtime</span> Web Crypto API (SubtleCrypto) · no dependencies · zero network I/O</p>
            <p><span className="text-zinc-400">security</span> preimage resistance: 2⁵¹² · forward secrecy: loss of output ⊄ loss of key</p>
          </div>
        </div>
      </div>
    </div>
  );
}
