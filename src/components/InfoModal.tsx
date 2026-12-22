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
            <p><span className="text-zinc-400">version</span> v2 — passwords differ from v1</p>
            <p><span className="text-zinc-400">KDF</span> PBKDF2-HMAC-SHA256 · 600 000 iter · 512-bit seed</p>
            <p><span className="text-zinc-400">input</span> UTF-8(masterKey ∥ "::" ∥ text)</p>
            <p><span className="text-zinc-400">salt</span> "VaultKey::v2::d3r1v4t10n::2026" ∥ len(text) ∥ len(key) ∥ L ∥ types — fixed and public, not random</p>
            <p><span className="text-zinc-400">stream</span> HMAC-SHA256(seed, 0) ∥ HMAC-SHA256(seed, 1) ∥ …</p>
            <p><span className="text-zinc-400">mapping</span> b mod |Σ|, skipping b ≥ 256 − (256 mod |Σ|) — no modulo bias</p>
            <p><span className="text-zinc-400">guarantee</span> ≥1 char per enabled type: a candidate missing one is discarded whole and the next is drawn</p>
            <p><span className="text-zinc-400">entropy</span> H ≤ L · log₂(|Σ|) bits &nbsp;·&nbsp; L=16, |Σ|=88 → ~103.4 bits, and never more than your master key</p>
            <p><span className="text-zinc-400">runtime</span> Web Crypto API (SubtleCrypto) · runs in your browser · stores and sends nothing</p>
            <p><span className="text-zinc-400">limits</span> no recovery if you forget the master key · if it leaks, change every site</p>
          </div>
        </div>
      </div>
    </div>
  );
}
