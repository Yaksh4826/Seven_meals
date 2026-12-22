"use client";

import { addDays, formatRange, todayISO, weekStartMonday } from "@/lib/dates";

export function WeekSwitcher({ weekStart, onChange }: { weekStart: string; onChange: (next: string) => void }) {
  const current = weekStartMonday(todayISO());
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous week"
          onClick={() => onChange(addDays(weekStart, -7))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ece7e4] text-lg hover:bg-[#fafafa]"
        >
          ←
        </button>
        <div>
          <p className="text-sm font-semibold">{formatRange(weekStart, addDays(weekStart, 6))}</p>
          <p className="text-xs text-[#6b7280]">Dinners only</p>
        </div>
        <button
          type="button"
          aria-label="Next week"
          onClick={() => onChange(addDays(weekStart, 7))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ece7e4] text-lg hover:bg-[#fafafa]"
        >
          →
        </button>
      </div>
      {weekStart !== current ? (
        <button
          type="button"
          onClick={() => onChange(current)}
          className="rounded-full bg-[#f3f4f6] px-3 py-1.5 text-sm font-medium"
        >
          This week
        </button>
      ) : (
        <span className="rounded-full bg-[#fdecee] px-3 py-1.5 text-sm font-medium text-[#e10600]">This week</span>
      )}
    </div>
  );
}
