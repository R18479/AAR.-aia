import { FileSpreadsheet, FileText, Image as ImageIcon, Trash2, X } from 'lucide-react';
import { RETAIL_SAMPLE_PRESETS, type RetailSamplePreset } from '../data/sampleDatasets';
import type { AnalysisSession, RiskLevel } from '../types/analytics';

interface MobileSessionsSheetProps {
  open: boolean;
  onClose: () => void;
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

export function MobileSessionsSheet({
  open,
  onClose,
  sessions,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  onSelectPreset,
  isAnalyzing,
}: MobileSessionsSheetProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Histórico de leituras da sessão"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-sm lg:hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82dvh] w-full flex-col rounded-t-3xl border-t border-cyan-400/35 bg-[#09101E] pb-safe"
      >
        {/* Drag handle */}
        <div
          aria-hidden="true"
          className="mx-auto my-3 h-1.5 w-10 rounded-full bg-slate-700"
        />

        <div className="flex items-center justify-between border-b border-slate-800/80 px-5 pb-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Leituras do AIA OS
            </h2>
            <p className="text-xs text-slate-400">
              Troque de relatório ou rode uma base de teste
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar histórico"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-[#060B16] text-slate-300"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          <div className="space-y-2">
            <p className="font-mono text-xs text-slate-400">
              Sessão atual ({sessions.length})
            </p>
            {sessions.map((session) => {
              const isActive = session.id === activeSessionId;
              const risk = riskLabel(session.analysis.nivelRiscoGeral);
              return (
                <div
                  key={session.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                    isActive
                      ? 'border-cyan-400/50 bg-cyan-400/12'
                      : 'border-slate-800 bg-[#060B16]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSession(session.id);
                      onClose();
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5 font-mono text-[11px]">
                      {session.source.mode === 'image' ? (
                        <ImageIcon className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                      ) : session.source.mode === 'pdf' ? (
                        <FileText className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                      ) : (
                        <FileSpreadsheet className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                      )}
                      <span className={`font-semibold ${risk.color}`}>
                        {risk.text}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-cyan-300 tabular">
                        Score {session.analysis.radarRisco?.scoreGeral ?? 0}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-500 tabular">
                        {session.createdAt}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-slate-100 truncate">
                      {session.analysis.tituloPainel}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`Remover ${session.analysis.tituloPainel}`}
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-slate-800/80 pt-4">
            <p className="font-mono text-xs text-amber-300">
              Bases de teste rápido
            </p>
            {RETAIL_SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => {
                  onClose();
                  onSelectPreset(preset);
                }}
                className="flex min-h-[56px] w-full flex-col justify-center rounded-xl border border-slate-800 bg-[#060B16] px-3.5 py-2.5 text-left active:bg-amber-400/10 disabled:opacity-50"
              >
                <span className="text-sm font-medium text-slate-100">
                  {preset.label}
                </span>
                <span className="text-xs text-slate-400">{preset.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
