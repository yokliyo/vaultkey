import { useMemo } from "react";

interface StrengthMeterProps {
  entropy: number;
}

function getStrengthInfo(entropy: number) {
  if (entropy >= 128) return { label: "Muy fuerte", color: "bg-white", textColor: "text-white", level: 5, emoji: "" };
  if (entropy >= 100) return { label: "Fuerte", color: "bg-zinc-300", textColor: "text-zinc-300", level: 4, emoji: "" };
  if (entropy >= 70) return { label: "Buena", color: "bg-zinc-400", textColor: "text-zinc-400", level: 3, emoji: "" };
  if (entropy >= 50) return { label: "Moderada", color: "bg-zinc-500", textColor: "text-zinc-500", level: 2, emoji: "" };
  return { label: "Débil", color: "bg-zinc-600", textColor: "text-zinc-600", level: 1, emoji: "" };
}

export default function StrengthMeter({ entropy }: StrengthMeterProps) {
  const info = useMemo(() => getStrengthInfo(entropy), [entropy]);

  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
            i <= info.level ? info.color : "bg-white/10"
          }`}
        />
      ))}
    </div>
  );
}
