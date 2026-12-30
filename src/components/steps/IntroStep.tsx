import { useEffect, useRef, useState } from "react";

const LETTERS = "VaultKey".split("");

interface IntroStepProps {
  onNext: () => void;
  onShowInfo: () => void;
}

function LockBadge() {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setVisible(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => { document.removeEventListener("mousedown", handler); document.removeEventListener("touchstart", handler); };
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onClick={() => setVisible((v) => !v)}
        className="text-zinc-700 transition-colors hover:text-zinc-400"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      </button>
      {visible && (
        <div className="absolute bottom-full left-1/2 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400 shadow-lg">
          Todo se procesa localmente
        </div>
      )}
    </div>
  );
}

export default function IntroStep({ onNext, onShowInfo }: IntroStepProps) {
  const [logoVisible, setLogoVisible] = useState(false);
  const [lettersVisible, setLettersVisible] = useState(false);
  const [iconsVisible, setIconsVisible] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setLogoVisible(true), 150);
    const t2 = setTimeout(() => setLettersVisible(true), 600);
    const t3 = setTimeout(() => setIconsVisible(true), 1350);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") onNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onNext]);

  const isTouch = typeof window !== "undefined" && ("ontouchstart" in window || navigator.maxTouchPoints > 0);

  return (
    <div className="flex flex-col items-center py-8 text-center">
      {/* Logo */}
      <div
        className="mb-8 inline-flex h-20 w-20 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900"
        style={{
          opacity: logoVisible ? 1 : 0,
          transform: logoVisible ? "scale(1)" : "scale(0.75)",
          transition: "opacity 0.5s cubic-bezier(0.34,1.4,0.64,1), transform 0.5s cubic-bezier(0.34,1.4,0.64,1)",
        }}
      >
        <svg className="h-10 w-10 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
        </svg>
      </div>

      {/* Title letters */}
      <h1 className="relative mb-4 text-5xl font-bold tracking-tight text-white" aria-label="VaultKey">
        {LETTERS.map((letter, i) => (
          <span
            key={i}
            className="letter"
            style={{
              animationDelay: `${i * 85}ms`,
              animationPlayState: lettersVisible ? "running" : "paused",
              opacity: lettersVisible ? undefined : 0,
            }}
          >
            {letter}
          </span>
        ))}
        <span
          className="absolute bottom-1.5 left-full ml-1.5 font-mono text-xs font-normal tracking-normal text-zinc-600"
          style={{ opacity: iconsVisible ? 1 : 0, transition: "opacity 0.4s ease" }}
        >
          v2
        </span>
      </h1>

      {/* Icons */}
      <div className="mt-10 flex items-center gap-5">
        <button
          onClick={onShowInfo}
          className="text-zinc-700 transition-colors hover:text-zinc-400"
          style={{
            opacity: iconsVisible ? 1 : 0,
            transform: iconsVisible ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.4s ease, transform 0.4s ease",
          }}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <div
          style={{
            opacity: iconsVisible ? 1 : 0,
            transform: iconsVisible ? "translateY(0)" : "translateY(10px)",
            transition: "opacity 0.4s ease 0.12s, transform 0.4s ease 0.12s",
          }}
        >
          <LockBadge />
        </div>
      </div>

    </div>
  );
}
