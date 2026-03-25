"use client"

import { LEVEL } from "@/lib/constants"

export function LevelToggle({ value, onChange }: { value: string; onChange: (level: string) => void }) {
  const levels = [
    { key: LEVEL.GOOD, label: "T", color: "bg-green-600" },
    { key: LEVEL.COMPLETED, label: "H", color: "bg-yellow-500" },
    { key: LEVEL.NOT_COMPLETED, label: "CĐ", color: "bg-red-500" },
  ]

  return (
    <div className="inline-flex gap-0.5 rounded-md border p-0.5">
      {levels.map((l) => (
        <button
          key={l.key}
          type="button"
          onClick={() => onChange(l.key)}
          className={`rounded px-2.5 py-1.5 text-xs font-medium transition-colors ${
            value === l.key ? `${l.color} text-white` : "text-muted-foreground hover:bg-muted"
          }`}
          title={l.key === LEVEL.GOOD ? "Tốt" : l.key === LEVEL.COMPLETED ? "Hoàn thành" : "Chưa đạt"}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
