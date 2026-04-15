import { useMemo } from "react";

interface StrengthMeterProps {
  entropy: number;
}

function getStrengthInfo(entropy: number) {
  if (entropy >= 128) return { label: "Muy fuerte", color: "bg-emerald-500", textColor: "text-emerald-400", level: 5, emoji: "🛡️" };
  if (entropy >= 100) return { label: "Fuerte", color: "bg-green-500", textColor: "text-green-400", level: 4, emoji: "💪" };
  if (entropy >= 70) return { label: "Buena", color: "bg-yellow-500", textColor: "text-yellow-400", level: 3, emoji: "👍" };
  if (entropy >= 50) return { label: "Moderada", color: "bg-orange-500", textColor: "text-orange-400", level: 2, emoji: "⚠️" };
  return { label: "Débil", color: "bg-red-500", textColor: "text-red-400", level: 1, emoji: "❌" };
}

export default function StrengthMeter({ entropy }: StrengthMeterProps) {
  const info = useMemo(() => getStrengthInfo(entropy), [entropy]);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-400">Fortaleza</span>
        <span className={`font-medium ${info.textColor}`}>
          {info.emoji} {info.label} ({entropy} bits)
        </span>
      </div>
      <div className="flex gap-1.5">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-full transition-all duration-500 ${
              i <= info.level ? info.color : "bg-slate-700"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
