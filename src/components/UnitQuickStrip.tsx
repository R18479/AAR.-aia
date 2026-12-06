import { ArrowUpRight, Building2 } from 'lucide-react';
import type { RadarRiskClass, UnitProfile } from '../types/analytics';

interface UnitQuickStripProps {
  units: UnitProfile[];
  onInspectUnit: (unitId: string) => void;
  onOpenAllUnits: () => void;
}

function scoreColor(level: RadarRiskClass) {
  switch (level) {
    case 'CRITICO':
      return 'text-rose-400 border-rose-500/35';
    case 'ALTO':
      return 'text-orange-400 border-orange-400/35';
    case 'MEDIO':
      return 'text-amber-300 border-amber-400/35';
    default:
      return 'text-emerald-400 border-emerald-400/35';
  }
}

export function UnitQuickStrip({
  units,
  onInspectUnit,
  onOpenAllUnits,
}: UnitQuickStripProps) {
  if (!units || units.length === 0) return null;

  const sorted = [...units].sort((a, b) => b.scoreRisco - a.scoreRisco);

  return (
    <section className="hud-panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-base">
            Unidades Mapeadas ({units.length})
          </h2>
        </div>

        <button
          type="button"
          onClick={onOpenAllUnits}
          className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200 whitespace-nowrap shrink-0"
        >
          <span>Abrir Mapa & Comparar</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 flex items-stretch gap-2.5 overflow-x-auto pb-1 no-scrollbar">
        {sorted.map((unit) => {
          const tone = scoreColor(unit.nivelRisco);
          return (
            <button
              key={unit.id}
              type="button"
              onClick={() => onInspectUnit(unit.id)}
              className={`group flex min-w-[178px] shrink-0 flex-col justify-between rounded-xl border bg-[#060B16] p-3 text-left transition-colors hover:bg-cyan-400/[0.05] active:scale-[0.99] ${tone}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 group-hover:text-cyan-200 line-clamp-1">
                  {unit.nome}
                </span>
                <span className="font-mono text-xs font-bold tabular shrink-0">
                  {unit.scoreRisco}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 font-mono text-[11px] text-slate-400 tabular">
                <span className="truncate">{unit.perdaTotal}</span>
                <span className="shrink-0">{unit.percentualPerda}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
