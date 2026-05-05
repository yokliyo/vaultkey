import { useCallback, useEffect, useState } from "react";
import { generatePassword, calculateEntropy, getCharsetSize } from "../lib/crypto";
import InfoModal from "./InfoModal";
import IntroStep from "./steps/IntroStep";
import TextStep from "./steps/TextStep";
import MasterKeyStep from "./steps/MasterKeyStep";
import OptionsStep from "./steps/OptionsStep";
import ResultStep from "./steps/ResultStep";

type Step = "intro" | "text" | "masterkey" | "options" | "result";

export default function PasswordGenerator() {
  const [step, setStep] = useState<Step>("intro");
  const [stepKey, setStepKey] = useState(0);
  const [isExiting, setIsExiting] = useState(false);

  const [text, setText] = useState("");
  const [masterKey, setMasterKey] = useState("");
  const [length, setLength] = useState(16);
  const [includeUppercase, setIncludeUppercase] = useState(true);
  const [includeLowercase, setIncludeLowercase] = useState(true);
  const [includeDigits, setIncludeDigits] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [password, setPassword] = useState("");
  const [entropy, setEntropy] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [showInfo, setShowInfo] = useState(false);

  const advance = useCallback((nextStep: Step) => {
    setIsExiting(true);
    setTimeout(() => {
      setStep(nextStep);
      setStepKey((k) => k + 1);
      setIsExiting(false);
    }, 220);
  }, []);

  const goBack = useCallback(() => {
    if (showInfo) { setShowInfo(false); return; }
    const prev: Partial<Record<Step, Step>> = {
      text: "intro", masterkey: "text", options: "masterkey", result: "options",
    };
    const prevStep = prev[step];
    if (prevStep) advance(prevStep);
  }, [step, showInfo, advance]);

  const handleToggle = useCallback(
    (key: "uppercase" | "lowercase" | "digits" | "symbols") => {
      const stateMap = {
        uppercase: [includeUppercase, setIncludeUppercase] as const,
        lowercase: [includeLowercase, setIncludeLowercase] as const,
        digits:    [includeDigits,    setIncludeDigits]    as const,
        symbols:   [includeSymbols,   setIncludeSymbols]   as const,
      };
      const activeCount = [includeUppercase, includeLowercase, includeDigits, includeSymbols].filter(Boolean).length;
      const [current, setter] = stateMap[key];
      if (current && activeCount <= 1) return;
      setter(!current);
    },
    [includeUppercase, includeLowercase, includeDigits, includeSymbols]
  );

  const handleGenerate = useCallback(async () => {
    setError("");
    const charsetSize = getCharsetSize({ includeLowercase, includeUppercase, includeDigits, includeSymbols });
    if (charsetSize === 0) {
      setError("Selecciona al menos un tipo de carácter");
      return;
    }
    setIsGenerating(true);
    try {
      const result = await generatePassword({ text, masterKey, length, includeUppercase, includeLowercase, includeDigits, includeSymbols });
      setPassword(result);
      setEntropy(calculateEntropy(length, charsetSize));
      advance("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al generar la contraseña");
    } finally {
      setIsGenerating(false);
    }
  }, [text, masterKey, length, includeUppercase, includeLowercase, includeDigits, includeSymbols, advance]);

  const goForward = useCallback(() => {
    if (step === "intro") { advance("text"); return; }
    if (step === "text" && text.trim()) { advance("masterkey"); return; }
    if (step === "masterkey" && masterKey.trim()) { advance("options"); return; }
    if (step === "options") { handleGenerate(); return; }
  }, [step, text, masterKey, advance, handleGenerate]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") goBack();
      if (e.key === "Enter" && step === "options") goForward();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goBack, goForward, step]);

  const handleReset = useCallback(() => {
    setPassword("");
    setError("");
    setText("");
    setMasterKey("");
    advance("intro");
  }, [advance]);

  const charsetSize = getCharsetSize({ includeLowercase, includeUppercase, includeDigits, includeSymbols });

  return (
    <>
      <div
        className="flex w-full max-w-sm flex-col justify-center min-h-[100dvh]"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("button, input, label, svg")) return;
          if (step === "intro") { goForward(); return; }
          if (e.clientX < window.innerWidth / 2) {
            goBack();
          } else {
            if (step !== "result") goForward();
          }
        }}
      >
        {/* Step content */}
        <div style={{ opacity: isExiting ? 0 : 1, transition: "opacity 0.22s ease" }}>
          <div key={stepKey} className="animate-slide-in">
            {step === "intro" && (
              <IntroStep onNext={() => advance("text")} onShowInfo={() => setShowInfo(true)} />
            )}
            {step === "text" && (
              <TextStep
                value={text}
                onChange={setText}
                onNext={() => { if (text.trim()) advance("masterkey"); }}
              />
            )}
            {step === "masterkey" && (
              <MasterKeyStep
                value={masterKey}
                onChange={setMasterKey}
                onNext={() => { if (masterKey.trim()) advance("options"); }}
              />
            )}
            {step === "options" && (
              <OptionsStep
                length={length}
                onLengthChange={setLength}
                includeUppercase={includeUppercase}
                includeLowercase={includeLowercase}
                includeDigits={includeDigits}
                includeSymbols={includeSymbols}
                onToggle={handleToggle}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
                error={error}
              />
            )}
            {step === "result" && (
              <ResultStep
                password={password}
                entropy={entropy}
                length={length}
                onReset={handleReset}
              />
            )}
          </div>
        </div>

      </div>

      <InfoModal isOpen={showInfo} onClose={() => setShowInfo(false)} />
    </>
  );
}
