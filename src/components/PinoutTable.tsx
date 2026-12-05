'use client';

import {
  SIGNAL_LABELS,
  WIRE_COLORS,
  type ResolvedLocation,
  type WireDefinition,
} from '@/lib/schema';
import { UI_TEXT } from '@/lib/i18n';
import { useWorkbenchStore } from '@/store/useWorkbenchStore';

interface PinoutTableProps {
  wires: WireDefinition[];
  wireLocations: Record<string, ResolvedLocation[]>;
}

export function PinoutTable({ wires, wireLocations }: PinoutTableProps) {
  const locale = useWorkbenchStore((s) => s.locale);
  const hoveredWireId = useWorkbenchStore((s) => s.hoveredWireId);
  const pinnedWireId = useWorkbenchStore((s) => s.pinnedWireId);
  const setHoveredWire = useWorkbenchStore((s) => s.setHoveredWire);
  const togglePinnedWire = useWorkbenchStore((s) => s.togglePinnedWire);

  const t = UI_TEXT[locale];
  const activeWireId = pinnedWireId ?? hoveredWireId;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 id="pinout-caption" className="text-xs font-medium text-slate-600">
          {t.pinoutSubtitle}
        </h3>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="pinout-caption"
        className="pinout-table-wrapper rounded-2xl border border-slate-900/[0.08] bg-white/55"
      >
        <table
          className="pinout-table text-left text-sm"
          style={
            {
              '--label-1': `"${t.colConnection}"`,
              '--label-2': `"${t.colSignal}"`,
              '--label-3': `"${t.colCodeSource}"`,
              '--label-4': `"${t.colNotes}"`,
            } as React.CSSProperties
          }
        >
          <thead>
            <tr className="border-b border-slate-900/[0.08] text-xs uppercase tracking-wider text-slate-500">
              <th scope="col" className="px-3.5 py-2.5">
                {t.colConnection}
              </th>
              <th scope="col" className="px-3.5 py-2.5">
                {t.colSignal}
              </th>
              <th scope="col" className="px-3.5 py-2.5">
                {t.colCodeSource}
              </th>
              <th scope="col" className="px-3.5 py-2.5">
                {t.colNotes}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-900/[0.06]">
            {wires.map((wire) => {
              const color = wire.color ?? WIRE_COLORS[wire.signalType];
              const locs = wireLocations[wire.id] ?? [];
              const firstLoc = locs[0];
              const isSelected = activeWireId === wire.id;

              return (
                <tr
                  key={wire.id}
                  onMouseEnter={() => setHoveredWire(wire.id, 'table')}
                  onMouseLeave={() => {
                    if (hoveredWireId === wire.id) setHoveredWire(null);
                  }}
                  onClick={() => togglePinnedWire(wire.id, 'table', firstLoc?.file ?? null)}
                  className={`cursor-pointer transition ${
                    isSelected
                      ? 'bg-[#007AFF]/12 text-slate-900'
                      : 'text-slate-700 hover:bg-white/70'
                  }`}
                >
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                      />
                      <span className="font-semibold text-slate-900">
                        {wire.from.part}.{wire.from.pin}
                      </span>
                      <span className="text-slate-400">→</span>
                      <span className="font-semibold text-[#0066CC]">
                        {wire.to.part}.{wire.to.pin}
                      </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5">
                    <span className="rounded-full bg-[#007AFF]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#0066CC]">
                      {SIGNAL_LABELS[wire.signalType]}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3.5 py-2.5 font-mono text-xs">
                    {firstLoc ? (
                      <span className="font-medium text-[#0066CC]">
                        {firstLoc.file}:L{firstLoc.lines.slice(0, 3).join(',')}
                      </span>
                    ) : (
                      <span className="text-slate-500">{t.powerRail}</span>
                    )}
                  </td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-600">
                    {wire.powerNote ?? wire.tooltip}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
