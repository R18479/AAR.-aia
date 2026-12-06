import { FileText } from 'lucide-react';
import type { SourcePayload } from '../types/analytics';

interface AnalysisSkeletonProps {
  pendingSource: SourcePayload | null;
}

const PIPELINE_STEPS = [
  '01. Leitor Inteligente',
  '02. Validador de Dados',
  '03. Motor de KPIs',
  '04. Motor Estatístico',
  '05. Radar de Risco',
  '06. Consultor Estratégico',
  '07. Relatório Executivo',
];

export function AnalysisSkeleton({ pendingSource }: AnalysisSkeletonProps) {
  return (
    <div
      className="mx-auto w-full max-w-[1280px] space-y-5 sm:space-y-6"
      aria-busy="true"
      aria-live="polite"
    >
      {/* Header status banner matching AIA OS response standard */}
      <div className="hud-panel p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold text-cyan-400">
              AIA OS ANALISANDO...
            </p>
            <h2 className="font-display text-lg font-semibold text-slate-100 sm:text-xl">
              {pendingSource
                ? `Auditando ${pendingSource.fileName}`
                : 'Executando módulos analíticos...'}
            </h2>
            <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">
              {pendingSource?.mode === 'image'
                ? 'Extraindo métricas visíveis, validando leitura e calculando radar de risco.'
                : pendingSource?.mode === 'pdf'
                  ? 'Lendo todas as páginas, tabelas e gráficos do documento PDF sem alterar valores.'
                  : 'Validando integridade tabular, concentração de perdas e score de risco.'}
            </p>
          </div>

          {pendingSource?.mode === 'image' && pendingSource.imageDataUrl && (
            <div className="relative h-20 w-36 shrink-0 overflow-hidden rounded-xl border border-cyan-400/40 bg-[#050810]">
              <img
                src={pendingSource.imageDataUrl}
                alt="Prévia do dashboard em análise"
                className="h-full w-full object-cover opacity-75"
              />
              <div
                aria-hidden="true"
                className="animate-hud-scan absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent"
              />
            </div>
          )}

          {pendingSource?.mode === 'pdf' && (
            <div className="relative flex h-20 w-36 shrink-0 flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-cyan-400/40 bg-[#050810] px-2 text-center">
              <FileText className="h-6 w-6 text-cyan-300" aria-hidden="true" />
              <span className="font-mono text-[11px] text-slate-300 tabular">
                PDF · {(pendingSource.fileSizeBytes / 1024).toFixed(0)} KB
              </span>
              <div
                aria-hidden="true"
                className="animate-hud-scan absolute inset-x-0 top-0 h-5 bg-gradient-to-b from-transparent via-cyan-400/50 to-transparent"
              />
            </div>
          )}
        </div>

        {/* Pipeline modules strip */}
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-slate-800/80 pt-3 font-mono text-[11px] text-slate-400">
          {PIPELINE_STEPS.map((step, i) => (
            <span key={step} className="inline-flex items-center gap-2">
              <span className={i < 3 ? 'text-cyan-300' : 'text-slate-500'}>
                {step}
              </span>
              {i < PIPELINE_STEPS.length - 1 && (
                <span aria-hidden="true" className="text-slate-700">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* Mobile 2-col / Desktop 4-col KPI Grid Skeleton */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="hud-panel space-y-3 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="h-3 w-20 animate-pulse rounded bg-slate-800" />
              <div className="h-3 w-12 animate-pulse rounded bg-slate-800" />
            </div>
            <div className="h-7 w-24 animate-pulse rounded bg-slate-800/90" />
            <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
              <div className="h-2.5 w-full animate-pulse rounded bg-slate-800/70" />
              <div className="h-2.5 w-2/3 animate-pulse rounded bg-slate-800/50" />
            </div>
          </div>
        ))}
      </div>

      {/* Radar & Diagnostics Skeleton */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="hud-panel space-y-4 p-5 sm:p-6">
          <div className="h-5 w-44 animate-pulse rounded bg-slate-800" />
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="h-3.5 w-48 animate-pulse rounded bg-slate-800/80" />
              <div className="h-2.5 w-full animate-pulse rounded bg-slate-800/60" />
            </div>
          ))}
        </div>
        <div className="hud-panel space-y-4 p-5 sm:p-6">
          <div className="h-5 w-40 animate-pulse rounded bg-slate-800" />
          {[1, 2, 3].map((idx) => (
            <div key={idx} className="space-y-2 border-t border-slate-800/80 pt-3">
              <div className="h-3.5 w-52 animate-pulse rounded bg-slate-800/80" />
              <div className="h-2.5 w-3/4 animate-pulse rounded bg-slate-800/50" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
