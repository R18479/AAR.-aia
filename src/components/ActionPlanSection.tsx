import { Check, Clock, User } from 'lucide-react';
import type { ActionItem, ActionPriority } from '../types/analytics';

interface ActionPlanSectionProps {
  actions: ActionItem[];
  completedIds: string[];
  onToggleAction: (id: string) => void;
}

function getPriorityStyle(priority: ActionPriority) {
  switch (priority) {
    case 'IMEDIATA':
      return {
        label: 'IMEDIATA',
        textClass: 'text-rose-400',
      };
    case 'TURNO':
      return {
        label: 'NO TURNO',
        textClass: 'text-amber-400',
      };
    default:
      return {
        label: 'CURTO PRAZO',
        textClass: 'text-cyan-400',
      };
  }
}

export function ActionPlanSection({
  actions,
  completedIds,
  onToggleAction,
}: ActionPlanSectionProps) {
  const completedCount = actions.filter((a) => completedIds.includes(a.id)).length;
  const totalCount = actions.length;
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
            Consultor Estratégico & Plano de Ação
          </h2>
          <p className="text-xs text-slate-400">
            Cadeia AIA: Problema → Evidência → Ação → Resultado esperado
          </p>
        </div>

        <div className="flex items-center gap-2.5 font-mono text-xs tabular">
          <span className="text-slate-300">
            {completedCount} de {totalCount} concluídas
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span className="font-semibold text-cyan-300">{percent}%</span>
        </div>
      </div>

      {/* Slim Progress Hairline */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
        <div
          className="h-full origin-left rounded-full bg-cyan-400 transition-transform duration-200"
          style={{ transform: `scaleX(${percent / 100})` }}
        />
      </div>

      <div className="hud-panel divide-y divide-slate-800/80">
        {actions.map((item) => {
          const isDone = completedIds.includes(item.id);
          const priority = getPriorityStyle(item.prioridade);

          return (
            <div
              key={item.id}
              onClick={() => onToggleAction(item.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleAction(item.id);
                }
              }}
              role="checkbox"
              aria-checked={isDone}
              tabIndex={0}
              className={`flex min-h-[72px] cursor-pointer items-start gap-3.5 px-4 py-4 transition-colors hover:bg-cyan-400/[0.03] active:bg-cyan-400/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 sm:gap-4 sm:px-5 ${
                isDone ? 'opacity-60' : ''
              }`}
            >
              <div
                aria-hidden="true"
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  isDone
                    ? 'border-cyan-400 bg-cyan-400/20 text-cyan-300'
                    : 'border-slate-600 bg-[#060B16] text-transparent'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] sm:text-xs">
                  <span className={`font-semibold ${priority.textClass}`}>
                    {priority.label}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-300">
                    <User className="h-3 w-3 text-slate-500" aria-hidden="true" />
                    {item.responsavel}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 text-amber-300/90 tabular">
                    <Clock className="h-3 w-3 text-amber-400/80" aria-hidden="true" />
                    {item.prazo}
                  </span>
                </div>

                {item.problema && (
                  <p className="text-xs text-slate-300">
                    <span className="font-mono text-[11px] text-rose-300">
                      Problema:{' '}
                    </span>
                    {item.problema}
                  </p>
                )}

                {item.evidencia && (
                  <p className="text-xs text-slate-400">
                    <span className="font-mono text-[11px] text-amber-300">
                      Evidência:{' '}
                    </span>
                    {item.evidencia}
                  </p>
                )}

                <p
                  className={`text-sm font-medium leading-snug ${
                    isDone ? 'line-through text-slate-400' : 'text-slate-100'
                  }`}
                >
                  <span className="font-mono text-xs font-normal text-cyan-300">
                    Ação:{' '}
                  </span>
                  {item.acao}
                </p>

                <p className="text-xs text-slate-400">
                  <span className="font-mono text-[11px] text-emerald-300">
                    Resultado esperado:{' '}
                  </span>
                  {item.impactoEsperado}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
