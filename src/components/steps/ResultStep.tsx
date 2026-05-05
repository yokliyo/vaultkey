import { useCallback, useEffect, useRef, useState } from "react";
import StrengthMeter from "../StrengthMeter";

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";

interface ResultStepProps {
  password: string;
  entropy: number;
  length: number;
  onReset: () => void;
}

export default function ResultStep({ password, entropy, length: _length, onReset }: ResultStepProps) {
  const [displayed, setDisplayed] = useState("");
  const [scrambleDone, setScrambleDone] = useState(false);
  const [showClear, setShowClear] = useState(true);
  const [copied, setCopied] = useState(false);
  const [copyKey, setCopyKey] = useState(0);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let frame = 0;
    const totalFrames = password.length * 4;
    const interval = setInterval(() => {
      frame++;
      const revealed = Math.floor((frame / totalFrames) * password.length);
      let result = password.slice(0, revealed);
      for (let i = revealed; i < password.length; i++) {
        result += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
      }
      setDisplayed(result);
      if (frame >= totalFrames) {
        clearInterval(interval);
        setDisplayed(password);
        setScrambleDone(true);
      }
    }, 18);
    return () => clearInterval(interval);
  }, [password]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(password);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = password;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setCopyKey((k) => k + 1);
    if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
  }, [password]);

  return (
    <div className="py-4">
      {/* Password display */}
      <div
        className="animate-fade-up mb-4 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-4"
        style={{ animationDelay: "60ms" }}
      >
        <div className="flex items-center gap-2">
          <code className={`min-w-0 flex-1 break-all font-mono text-sm leading-relaxed tracking-wide transition-all duration-300 ${
            showClear ? "text-zinc-200" : "select-none text-zinc-900"
          } ${!scrambleDone ? "text-zinc-500" : ""}`}>
            {showClear ? displayed || "•".repeat(password.length) : "•".repeat(password.length)}
          </code>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              onClick={() => setShowClear(!showClear)}
              className="rounded-md p-1.5 text-zinc-600 transition-colors hover:bg-zinc-800 hover:text-zinc-300"
              title={showClear ? "Ocultar" : "Mostrar"}
            >
              {showClear ? (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>

            {/* Copy button with Apple Pay-style check animation */}
            <button
              onClick={handleCopy}
              className="relative rounded-md p-1.5 transition-colors hover:bg-zinc-800"
              title="Copiar"
            >
              {copied ? (
                <span key={copyKey} className="animate-check-pop flex h-4 w-4 items-center justify-center rounded-full bg-white">
                  <svg className="animate-check-draw h-2.5 w-2.5" fill="none" viewBox="0 0 12 12" stroke="#09090b" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6l3 3 5-5" />
                  </svg>
                </span>
              ) : (
                <svg className="h-4 w-4 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Copiado label */}
        {copied && (
          <p key={copyKey} className="mt-2 text-center text-xs font-medium text-zinc-300" style={{ animation: "wordBounce 0.45s cubic-bezier(0.34,1.4,0.64,1) both" }}>
            Copiado
          </p>
        )}
      </div>

      {/* Strength meter */}
      <div className="animate-fade-up mb-8" style={{ animationDelay: "120ms" }}>
        <StrengthMeter entropy={entropy} />
      </div>

      {/* Reset */}
      <button
        onClick={onReset}
        className="animate-fade-up w-full rounded-xl border border-zinc-800 py-3 text-sm text-zinc-600 transition-all hover:border-zinc-700 hover:text-zinc-300"
        style={{ animationDelay: "180ms" }}
      >
        ←
      </button>
    </div>
  );
}
