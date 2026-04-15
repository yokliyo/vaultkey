import { useState, useCallback, useRef, useEffect } from "react";
import { generatePassword, calculateEntropy, getCharsetSize } from "../lib/crypto";
import StrengthMeter from "./StrengthMeter";
import InfoModal from "./InfoModal";

export default function PasswordGenerator() {
  const [text, setText] = useState("");
  const [masterKey, setMasterKey] = useState("");
  const [length, setLength] = useState(16);
  const [includeUppercase, setIncludeUppercase] = useState(true);
  const [includeLowercase, setIncludeLowercase] = useState(true);
  const [includeDigits, setIncludeDigits] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [password, setPassword] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showMasterKey, setShowMasterKey] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [error, setError] = useState("");
  const [lastGenParams, setLastGenParams] = useState<{ length: number; charsetSize: number } | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
    };
  }, []);

  const charsetSize = getCharsetSize({
    includeLowercase,
    includeUppercase,
    includeDigits,
    includeSymbols,
  });

  const entropy = lastGenParams
    ? calculateEntropy(lastGenParams.length, lastGenParams.charsetSize)
    : 0;

  const handleGenerate = useCallback(async () => {
    setError("");
    if (!text.trim()) {
      setError("Ingresa un texto personalizado");
      return;
    }
    if (!masterKey.trim()) {
      setError("Ingresa tu clave maestra");
      return;
    }
    if (charsetSize === 0) {
      setError("Selecciona al menos un tipo de carácter");
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generatePassword({
        text: text.trim(),
        masterKey: masterKey.trim(),
        length,
        includeUppercase,
        includeLowercase,
        includeDigits,
        includeSymbols,
      });
      setPassword(result);
      setLastGenParams({ length, charsetSize });
      setShowPassword(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar la contraseña");
    } finally {
      setIsGenerating(false);
    }
  }, [text, masterKey, length, includeUppercase, includeLowercase, includeDigits, includeSymbols, charsetSize]);

  const handleCopy = useCallback(async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = password;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      if (copyTimeoutRef.current) clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = setTimeout(() => setCopied(false), 2000);
    }
  }, [password]);

  const toggleOption = (setter: React.Dispatch<React.SetStateAction<boolean>>, currentValue: boolean) => {
    // Prevent disabling all options
    const activeCount = [includeUppercase, includeLowercase, includeDigits, includeSymbols].filter(Boolean).length;
    if (currentValue && activeCount <= 1) return;
    setter(!currentValue);
  };

  return (
    <>
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/25">
            <svg className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            VaultKey
          </h1>
          <p className="mt-2 text-slate-400">
            Generador de contraseñas determinístico y seguro
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/50 p-6 shadow-xl backdrop-blur-sm">
          {/* Text Input */}
          <div className="mb-4">
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Texto personalizado
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </span>
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder='Ej: "google [correo@gmail.com]"'
                className="w-full rounded-xl border border-slate-600 bg-slate-900/50 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Identifica el servicio o cuenta (ej: nombre del sitio + email)
            </p>
          </div>

          {/* Master Key Input */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Clave maestra
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
              </span>
              <input
                type={showMasterKey ? "text" : "password"}
                value={masterKey}
                onChange={(e) => setMasterKey(e.target.value)}
                placeholder="Tu clave maestra secreta"
                className="w-full rounded-xl border border-slate-600 bg-slate-900/50 py-3 pl-10 pr-12 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/50"
              />
              <button
                type="button"
                onClick={() => setShowMasterKey(!showMasterKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 transition-colors hover:text-slate-300"
                title={showMasterKey ? "Ocultar" : "Mostrar"}
              >
                {showMasterKey ? (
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
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Única contraseña que necesitas recordar. Nunca se almacena.
            </p>
          </div>

          {/* Divider */}
          <div className="mb-5 border-t border-slate-700/50" />

          {/* Length Slider */}
          <div className="mb-5">
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm font-medium text-slate-300">Longitud</label>
              <span className="rounded-lg bg-slate-700 px-3 py-1 text-sm font-mono font-semibold text-cyan-400">
                {length}
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={40}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full cursor-pointer accent-cyan-500"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-600">
              <span>8</span>
              <span>16</span>
              <span>24</span>
              <span>32</span>
              <span>40</span>
            </div>
          </div>

          {/* Character Options */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium text-slate-300">
              Tipos de caracteres
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Minúsculas", sublabel: "a-z", value: includeLowercase, setter: setIncludeLowercase },
                { label: "Mayúsculas", sublabel: "A-Z", value: includeUppercase, setter: setIncludeUppercase },
                { label: "Números", sublabel: "0-9", value: includeDigits, setter: setIncludeDigits },
                { label: "Símbolos", sublabel: "!@#$%", value: includeSymbols, setter: setIncludeSymbols },
              ].map((opt) => (
                <button
                  key={opt.label}
                  onClick={() => toggleOption(opt.setter, opt.value)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-all ${
                    opt.value
                      ? "border-cyan-500/50 bg-cyan-500/10 text-white"
                      : "border-slate-700 bg-slate-900/30 text-slate-500 hover:border-slate-600"
                  }`}
                >
                  <div
                    className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs transition-all ${
                      opt.value
                        ? "border-cyan-500 bg-cyan-500 text-white"
                        : "border-slate-600"
                    }`}
                  >
                    {opt.value && (
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </div>
                  <div>
                    <span className="font-medium">{opt.label}</span>
                    <span className="ml-1.5 font-mono text-xs text-slate-500">{opt.sublabel}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 rounded-xl border border-red-800/50 bg-red-900/20 px-4 py-3 text-sm text-red-300">
              ⚠️ {error}
            </div>
          )}

          {/* Generate Button */}
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 py-3.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition-all hover:shadow-cyan-500/40 hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            {isGenerating ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Derivando contraseña...
              </span>
            ) : (
              <span className="flex items-center justify-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Generar contraseña
              </span>
            )}
          </button>
        </div>

        {/* Result Card */}
        {password && (
          <div className="mt-4 rounded-2xl border border-slate-700/50 bg-slate-800/50 p-6 shadow-xl backdrop-blur-sm animate-in">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-400">Contraseña generada</h3>
              <div className="flex gap-1">
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
                  title={showPassword ? "Ocultar" : "Mostrar"}
                >
                  {showPassword ? (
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
                <button
                  onClick={handleCopy}
                  className={`rounded-lg p-2 transition-all ${
                    copied
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "text-slate-400 hover:bg-slate-700 hover:text-white"
                  }`}
                  title="Copiar"
                >
                  {copied ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Password display */}
            <div className="mb-4 rounded-xl border border-slate-600/50 bg-slate-900 px-4 py-3.5">
              <code className="block break-all text-center font-mono text-lg tracking-wider text-cyan-300">
                {showPassword ? password : "•".repeat(password.length)}
              </code>
            </div>

            {/* Copied feedback */}
            {copied && (
              <div className="mb-3 text-center text-sm text-emerald-400">
                ✅ ¡Copiada al portapapeles!
              </div>
            )}

            {/* Strength Meter */}
            <StrengthMeter entropy={entropy} />

            {/* Details */}
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-400">
                {length} caracteres
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-400">
                {charsetSize} posibles
              </span>
              <span className="rounded-full border border-slate-700 bg-slate-800 px-3 py-1 text-xs text-slate-400">
                PBKDF2 · 600K iter
              </span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-600">
          <button
            onClick={() => setShowInfo(true)}
            className="flex items-center gap-1 text-slate-500 transition-colors hover:text-cyan-400"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            ¿Cómo funciona?
          </button>
          <span className="text-slate-700">•</span>
          <span className="flex items-center gap-1">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
            Todo se procesa localmente
          </span>
        </div>
      </div>

      <InfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </>
  );
}
