import { FileSpreadsheet, FileText, Image as ImageIcon, Trash2 } from 'lucide-react';
import { RETAIL_SAMPLE_PRESETS, type RetailSamplePreset } from '../data/sampleDatasets';
import type { AnalysisSession, RiskLevel } from '../types/analytics';

interface SessionSidebarProps {
  sessions: AnalysisSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onSelectPreset: (preset: RetailSamplePreset) => void;
  isAnalyzing: boolean;
}

function riskLabel(level: RiskLevel) {
  switch (level) {
    case 'CRITICO':
      return { text: 'CRÍTICO', color: 'text-rose-400' };
    case 'ATENCAO':
      return { text: 'ATENÇÃO', color: 'text-amber-400' };
    default:
      return { text: 'ESTÁVEL', color: 'text-emerald-400' };
  }
}

export function SessionSidebar({
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onSelectPreset,
  isAnalyzing,
}: SessionSidebarProps) {
  return (
    <aside className="no-print hidden w-[264px] shrink-0 border-r border-slate-800/80 bg-[#060B15]/85 lg:flex lg:flex-col">
      <div className="flex-1 space-y-6 overflow-y-auto p-4">
        {/* Session History */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold text-slate-300">
              Leituras do AIA OS
            </h2>
            <span className="font-mono text-[11px] text-slate-500 tabular">
              {sessions.length}
            </span>
          </div>

          {sessions.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500">
              Os relatórios auditados aparecerão aqui para comparação automática.
            </p>
          ) : (
            <div className="space-y-2">
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                const risk = riskLabel(session.analysis.nivelRiscoGeral);
                const score = session.analysis.radarRisco?.scoreGeral ?? 0;
                return (
                  <div
                    key={session.id}
                    className={`group flex items-start justify-between gap-2 rounded-xl border p-3 transition-colors ${
                      isActive
                        ? 'border-cyan-400/50 bg-cyan-400/10'
                        : 'border-slate-800/80 bg-[#0B1220]/70 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectSession(session.id)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-none"
                    >
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        {session.source.mode === 'image' ? (
                          <ImageIcon
                            className="h-3 w-3 shrink-0 text-cyan-400"
                            aria-hidden="true"
                          />
                        ) : session.source.mode === 'pdf' ? (
                          <FileText
                            className="h-3 w-3 shrink-0 text-cyan-300"
                            aria-hidden="true"
                          />
                        ) : (
                          <FileSpreadsheet
                            className="h-3 w-3 shrink-0 text-amber-400"
                            aria-hidden="true"
                          />
                        )}
                        <span className={`font-semibold ${risk.color}`}>
                          {risk.text}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-cyan-300 tabular">{score}/100</span>
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                        <span className="text-slate-500 tabular">
                          {session.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-100 line-clamp-2">
                        {session.analysis.tituloPainel}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-slate-500 truncate">
                        {session.source.fileName}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteSession(session.id);
                      }}
                      aria-label={`Remover análise ${session.analysis.tituloPainel}`}
                      className="mt-0.5 p-1 text-slate-600 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100 focus-visible:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick-load Retail Presets */}
        <div className="space-y-3 border-t border-slate-800/80 pt-5">
          <h2 className="font-mono text-xs font-semibold text-amber-300/90">
            Bases de Teste Rápido
          </h2>
          <div className="space-y-2">
            {RETAIL_SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => onSelectPreset(preset)}
                className="w-full rounded-xl border border-slate-800/80 bg-[#0B1220]/60 p-3 text-left transition-colors hover:border-amber-400/45 hover:bg-amber-400/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-50"
              >
                <p className="text-xs font-medium text-slate-200">
                  {preset.label}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {preset.subtitle}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}
