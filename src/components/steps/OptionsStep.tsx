interface OptionsStepProps {
  length: number;
  onLengthChange: (v: number) => void;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeDigits: boolean;
  includeSymbols: boolean;
  onToggle: (key: "uppercase" | "lowercase" | "digits" | "symbols") => void;
  onGenerate: () => void;
  isGenerating: boolean;
  error: string;
}

export default function OptionsStep({
  length, onLengthChange,
  includeUppercase, includeLowercase, includeDigits, includeSymbols,
  onToggle, onGenerate, isGenerating, error,
}: OptionsStepProps) {
  const options = [
    { key: "uppercase" as const, symbol: "A", value: includeUppercase },
    { key: "lowercase" as const, symbol: "a", value: includeLowercase },
    { key: "digits"    as const, symbol: "0", value: includeDigits },
    { key: "symbols"   as const, symbol: "#", value: includeSymbols },
  ];

  return (
    <div className="py-4">
      {/* Length slider */}
      <div className="mb-8 animate-fade-up" style={{ animationDelay: "60ms" }}>
        <div className="mb-4 text-center">
          <span className="font-mono text-xl font-bold text-white">{length}</span>
        </div>
        <input
          type="range"
          min={8}
          max={40}
          value={length}
          onChange={(e) => onLengthChange(Number(e.target.value))}
          className="w-full cursor-pointer"
        />
      </div>

      {/* Character type toggles */}
      <div className="mb-8 animate-fade-up flex items-center justify-between border-b border-zinc-800 pb-6" style={{ animationDelay: "120ms" }}>
        {options.map((opt) => (
          <button
            key={opt.key}
            onClick={() => onToggle(opt.key)}
            className={`font-mono text-2xl font-bold tracking-tight transition-all duration-200 ${
              opt.value
                ? "text-white"
                : "text-zinc-800 hover:text-zinc-600"
            }`}
          >
            {opt.symbol}
          </button>
        ))}
      </div>

      {error && (
        <p className="mb-4 animate-fade-up text-sm text-zinc-500">⚠ {error}</p>
      )}

      <button
        onClick={onGenerate}
        disabled={isGenerating}
        className="animate-fade-up w-full rounded-xl bg-white py-3.5 text-sm font-semibold text-zinc-900 transition-all hover:bg-zinc-100 active:scale-[0.98] disabled:opacity-50"
        style={{ animationDelay: "360ms" }}
      >
        {isGenerating ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Generando...
          </span>
        ) : (
          "Generar"
        )}
      </button>
    </div>
  );
}
