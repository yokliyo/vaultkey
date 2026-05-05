import { useEffect, useRef } from "react";

interface TextStepProps {
  value: string;
  onChange: (v: string) => void;
  onNext: () => void;
}

export default function TextStep({ value, onChange, onNext }: TextStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="py-4">
      <div className="animate-fade-up" style={{ animationDelay: "0ms" }}>
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && value.trim()) onNext(); }}
          placeholder="'plataforma'  'usuario/correo'"
          className="w-full border-b-2 border-zinc-800 bg-transparent py-3 text-xl text-white placeholder-zinc-800 outline-none transition-colors duration-200 focus:border-zinc-500"
        />
      </div>

    </div>
  );
}
