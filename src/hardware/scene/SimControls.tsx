'use client';

import type { InteractionDefinition } from '@/lib/schema';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';

interface SimControlsProps {
  interactions?: InteractionDefinition[];
}

export function SimControls({ interactions }: SimControlsProps) {
  const simState = useWorkbenchStore((s) => s.simState);
  const toggleSimValue = useWorkbenchStore((s) => s.toggleSimValue);
  const setSimValue = useWorkbenchStore((s) => s.setSimValue);

  if (!interactions || interactions.length === 0) return null;

  return (
    <div className="liquid-pill flex max-w-[92vw] flex-wrap items-center justify-center gap-2.5 rounded-3xl px-3.5 py-2 sm:rounded-full sm:px-4">
      {interactions.map((item) => {
        if (item.kind === 'toggle') {
          const active = Boolean(simState[item.target.part]?.[item.target.prop]);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                toggleSimValue(item.target.part, item.target.prop, item.alsoTargets)
              }
              aria-pressed={active}
              className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-full bg-white/55 px-2.5 text-xs font-medium text-slate-800 transition hover:bg-white/85"
            >
              <span className="truncate max-w-[130px] sm:max-w-none">{item.label}</span>
              {/* Apple Liquid Glass Green Switch */}
              <span
                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-all duration-200 ${
                  active
                    ? 'bg-[#34C759] shadow-[0_0_12px_rgba(52,199,89,0.45)]'
                    : 'bg-slate-900/15'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    active ? 'translate-x-4' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
          );
        }

        const rawVal = simState[item.target.part]?.[item.target.prop];
        const val = typeof rawVal === 'number' ? rawVal : item.default;
        const pct = ((val - item.min) / (item.max - item.min || 1)) * 100;
        const shortLabel = item.label.replace(/^Góc\s+/i, '');

        return (
          <div
            key={item.id}
            className="flex items-center gap-2 rounded-full bg-white/55 px-3 py-1"
          >
            <label
              htmlFor={`sim-${item.id}`}
              className="shrink-0 text-[11px] font-semibold text-slate-700"
            >
              {shortLabel}
            </label>
            <input
              id={`sim-${item.id}`}
              type="range"
              min={item.min}
              max={item.max}
              step={item.step ?? 1}
              value={val}
              style={{ '--progress': `${pct}%` } as React.CSSProperties}
              onChange={(e) =>
                setSimValue(item.target.part, item.target.prop, Number(e.target.value))
              }
              className="liquid-slider w-20 cursor-pointer sm:w-24"
            />
            <span className="w-9 text-right font-mono text-[11px] font-semibold text-[#007AFF]">
              {val}
              {item.unit ?? ''}
            </span>
            {item.presets && (
              <div className="hidden items-center gap-1 md:flex">
                {[0, 90, 135, 180]
                  .filter((p) => item.presets!.includes(p))
                  .map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSimValue(item.target.part, item.target.prop, preset)}
                      className={`cursor-pointer rounded-full px-1.5 py-0.5 font-mono text-[10px] transition ${
                        val === preset
                          ? 'bg-[#007AFF] text-white shadow-xs'
                          : 'bg-slate-900/[0.06] text-slate-600 hover:bg-slate-900/12'
                      }`}
                    >
                      {preset}°
                    </button>
                  ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
