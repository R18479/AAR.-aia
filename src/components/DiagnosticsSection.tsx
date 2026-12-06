import { useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { DiagnosticItem, MetricStatus } from '../types/analytics';

interface DiagnosticsSectionProps {
  diagnostics: DiagnosticItem[];
  onAskAboutDiagnostic?: (topic: string) => void;
}

function getSeverityDisplay(sev: MetricStatus) {
  switch (sev) {
    case 'CRITICO':
      return {
        label: 'CRÍTICO',
        textClass: 'text-rose-400',
        borderClass: 'hud-panel-critical',
        Icon: AlertOctagon,
      };
    case 'ATENCAO':
      return {
        label: 'ATENÇÃO',
        textClass: 'text-amber-400',
        borderClass: 'hud-panel-amber',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: 'NORMAL',
        textClass: 'text-emerald-400',
        borderClass: 'hud-panel',
        Icon: CheckCircle2,
      };
  }
}

export function DiagnosticsSection({
  diagnostics,
  onAskAboutDiagnostic,
}: DiagnosticsSectionProps) {
  const [filter, setFilter] = useState<'TODOS' | MetricStatus>('TODOS');

  const filtered =
    filter === 'TODOS'
      ? diagnostics
      : diagnostics.filter((d) => d.severidade === filter);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
            Diagnóstico Operacional
          </h2>
          <p className="text-xs text-slate-400">
            Gargalos de ruptura, perdas, inventário, docas, caixa, margem e giro
          </p>
        </div>

        <div
          role="group"
          aria-label="Filtrar diagnósticos por severidade"
          className="no-print flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-[#070D19] p-1 no-scrollbar"
        >
          {(['TODOS', 'CRITICO', 'ATENCAO', 'NORMAL'] as const).map((level) => {
            const labels: Record<typeof level, string> = {
              TODOS: 'Todos',
              CRITICO: 'Crítico',
              ATENCAO: 'Atenção',
              NORMAL: 'Normal',
            };
            const active = filter === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => setFilter(level)}
                className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  active
                    ? 'border border-cyan-400/45 bg-cyan-400/15 text-cyan-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {labels[level]}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="hud-panel px-5 py-8 text-center text-sm text-slate-400">
          Nenhum diagnóstico neste nível de severidade.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item, idx) => {
            const sev = getSeverityDisplay(item.severidade);
            const SevIcon = sev.Icon;
            return (
              <article
                key={`${item.titulo}-${idx}`}
                className={`${sev.borderClass} flex flex-col justify-between p-4 sm:p-5`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                    <span className="text-cyan-300/90">{item.area}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${sev.textClass}`}
                    >
                      <SevIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{sev.label}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-sm font-semibold text-slate-100 sm:text-base">
                    {item.titulo}
                  </h3>

                  <div className="space-y-2 text-xs text-slate-300 sm:text-sm">
                    <p className="leading-relaxed">
                      <span className="font-semibold text-slate-200">
                        Causa provável:{' '}
                      </span>
                      {item.causaProvavel}
                    </p>
                    <p className="leading-relaxed">
                      <span className="font-semibold text-amber-300/95">
                        Impacto estimado:{' '}
                      </span>
                      {item.impactoEstimado}
                    </p>
                  </div>
                </div>

                {onAskAboutDiagnostic && (
                  <div className="no-print mt-4 border-t border-slate-800/80 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAskAboutDiagnostic(
                          `Detalhe com base nos dados carregados como atacar o gargalo "${item.titulo}" na área de ${item.area} ainda neste turno.`
                        )
                      }
                      className="inline-flex min-h-[40px] items-center text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                    >
                      Consultar no Chat AIA →
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
