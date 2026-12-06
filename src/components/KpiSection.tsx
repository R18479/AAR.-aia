import { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  History,
  Printer,
} from 'lucide-react';
import type {
  AnalysisResult,
  KpiGroup,
  MetricStatus,
  RiskLevel,
  SourcePayload,
} from '../types/analytics';

interface KpiSectionProps {
  analysis: AnalysisResult;
  source: SourcePayload;
  sessionsCount: number;
  onOpenMobileHistory: () => void;
}

function getRiskPresentation(level: RiskLevel) {
  switch (level) {
    case 'CRITICO':
      return {
        label: 'Risco Crítico',
        textClass: 'text-rose-300',
        borderClass: 'border-rose-500/45 bg-rose-500/10',
        Icon: AlertOctagon,
      };
    case 'ATENCAO':
      return {
        label: 'Atenção Operacional',
        textClass: 'text-amber-300',
        borderClass: 'border-amber-400/45 bg-amber-400/10',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: 'Operação Estável',
        textClass: 'text-emerald-300',
        borderClass: 'border-emerald-400/40 bg-emerald-400/10',
        Icon: CheckCircle2,
      };
  }
}

function getStatusMeta(status: MetricStatus) {
  switch (status) {
    case 'CRITICO':
      return {
        label: 'CRÍTICO',
        panelClass: 'hud-panel-critical',
        textClass: 'text-rose-400',
        Icon: AlertOctagon,
      };
    case 'ATENCAO':
      return {
        label: 'ATENÇÃO',
        panelClass: 'hud-panel-amber',
        textClass: 'text-amber-400',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: 'NORMAL',
        panelClass: 'hud-panel',
        textClass: 'text-emerald-400',
        Icon: CheckCircle2,
      };
  }
}

const GROUP_LABELS: Record<KpiGroup, string> = {
  FINANCEIRO: 'Financeiro',
  OPERACIONAL: 'Operacional',
  PERDAS: 'Perdas',
};

export function KpiSection({
  analysis,
  source,
  sessionsCount,
  onOpenMobileHistory,
}: KpiSectionProps) {
  const [statusFilter, setStatusFilter] = useState<'TODOS' | MetricStatus>('TODOS');
  const [groupFilter, setGroupFilter] = useState<'TODOS' | KpiGroup>('TODOS');
  const [copied, setCopied] = useState(false);

  const risk = getRiskPresentation(analysis.nivelRiscoGeral);
  const RiskIcon = risk.Icon;

  const counts = {
    TODOS: analysis.kpis.length,
    CRITICO: analysis.kpis.filter((k) => k.status === 'CRITICO').length,
    ATENCAO: analysis.kpis.filter((k) => k.status === 'ATENCAO').length,
    NORMAL: analysis.kpis.filter((k) => k.status === 'NORMAL').length,
  };

  const visibleKpis = analysis.kpis.filter((k) => {
    const matchStatus = statusFilter === 'TODOS' || k.status === statusFilter;
    const matchGroup = groupFilter === 'TODOS' || k.grupo === groupFilter;
    return matchStatus && matchGroup;
  });

  const handleCopyBriefing = async () => {
    const lines = [
      `AIA OS V1.0 — ${analysis.tituloPainel}`,
      `Score de Risco: ${analysis.radarRisco?.scoreGeral ?? 0}/100 (${analysis.radarRisco?.classificacao ?? analysis.nivelRiscoGeral}) | Confiança: ${analysis.validacaoDados?.nivelConfianca ?? 0}%`,
      '',
      `Resumo Executivo: ${analysis.resumoExecutivo}`,
      `Conclusão Gerencial: ${analysis.conclusaoGerencial}`,
      '',
      'KPIs Principais:',
      ...analysis.kpis.map(
        (k) => `- [${k.grupo}] ${k.nome}: ${k.valor} (${k.variacao}) [${k.status}]`
      ),
      '',
      'Plano de Ação (Problema -> Evidência -> Ação -> Resultado):',
      ...analysis.planoAcao.map(
        (a, i) =>
          `${i + 1}. [${a.prioridade}] ${a.problema} | Evidência: ${a.evidencia} | Ação: ${a.acao} (${a.responsavel}, ${a.prazo}) | Resultado: ${a.impactoEsperado}`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const handleExportJson = () => {
    const payload = {
      sistema: 'AIA OS V1.0',
      exportadoEm: new Date().toISOString(),
      arquivoOrigem: source.fileName,
      analise: analysis,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aia-os-${source.fileName.replace(/\.[^.]+$/, '')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-5 sm:space-y-6">
      {/* Executive Header & Meeting-Ready Summary */}
      <div className="hud-panel p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-mono text-[11px] text-slate-400 sm:text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-semibold ${risk.borderClass} ${risk.textClass}`}
              >
                <RiskIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{risk.label}</span>
              </span>
              <span className="font-semibold text-cyan-300 tabular">
                Score {analysis.radarRisco?.scoreGeral ?? 0}/100
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular">
                Confiança {analysis.validacaoDados?.nivelConfianca ?? 0}%
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                ·
              </span>
              <span className="hidden truncate sm:inline">{source.fileName}</span>
            </div>

            <h1 className="font-display text-xl font-semibold tracking-tight text-slate-50 sm:text-3xl">
              {analysis.tituloPainel}
            </h1>

            <p className="font-mono text-[11px] text-slate-400 tabular">
              {source.mode === 'image'
                ? 'Leitura de Imagem BI'
                : source.mode === 'pdf'
                  ? `Documento PDF · ${(source.fileSizeBytes / 1024).toFixed(0)} KB`
                  : `${source.tabular?.totalRows ?? 0} linhas · ${source.tabular?.totalColumns ?? 0} colunas`}
              {' · '}
              {source.uploadedAt}
            </p>
          </div>

          {/* Mobile-friendly action controls (44px hitboxes) */}
          <div className="no-print flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
            <button
              type="button"
              onClick={onOpenMobileHistory}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#060B16] px-3 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/60 whitespace-nowrap shrink-0 lg:hidden"
            >
              <History className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
              <span className="tabular">Leituras ({sessionsCount})</span>
            </button>
            <button
              type="button"
              onClick={handleCopyBriefing}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                  <span>Copiar Relatório</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
              <span>Reunião</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-amber-400/60 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {/* Executive Summary + Management Conclusion */}
        <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-4">
          <div>
            <p className="font-mono text-[11px] text-cyan-400">Resumo Executivo</p>
            <p className="mt-1 max-w-4xl text-sm leading-relaxed text-slate-200 sm:text-[15px]">
              {analysis.resumoExecutivo}
            </p>
          </div>
          {analysis.conclusaoGerencial && (
            <div className="border-t border-slate-800/60 pt-3">
              <p className="font-mono text-[11px] text-amber-300">
                Conclusão Gerencial
              </p>
              <p className="mt-1 max-w-4xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {analysis.conclusaoGerencial}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* KPI Section Header + Dual Mobile-Scrollable Filters */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
              Motor de KPIs
            </h2>
            <p className="text-xs text-slate-400">
              Separados por categoria (financeiro, operacional e perdas) e status
            </p>
          </div>

          {/* Status Filter Strip */}
          <div
            role="group"
            aria-label="Filtrar KPIs por status"
            className="no-print flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-[#070D19] p-1 no-scrollbar"
          >
            {(
              [
                { id: 'TODOS', label: 'Todos' },
                { id: 'CRITICO', label: 'Crítico' },
                { id: 'ATENCAO', label: 'Atenção' },
                { id: 'NORMAL', label: 'Normal' },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    active
                      ? 'border border-cyan-400/45 bg-cyan-400/15 text-cyan-200'
                      : 'border border-transparent text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] tabular opacity-80">
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Group Filter Strip */}
        <div
          role="group"
          aria-label="Filtrar KPIs por grupo"
          className="no-print flex items-center gap-2 overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'TODOS', label: 'Todos os grupos' },
              { id: 'PERDAS', label: 'Perdas' },
              { id: 'FINANCEIRO', label: 'Financeiro' },
              { id: 'OPERACIONAL', label: 'Operacional' },
            ] as const
          ).map((g) => {
            const active = groupFilter === g.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setGroupFilter(g.id)}
                className={`h-9 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  active
                    ? 'border-amber-400/50 bg-amber-400/12 text-amber-200'
                    : 'border-slate-800/90 bg-[#070D19] text-slate-400 hover:text-slate-200'
                }`}
              >
                {g.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile 2-column / Desktop 4-column KPI Grid */}
      {visibleKpis.length === 0 ? (
        <div className="hud-panel px-5 py-8 text-center text-sm text-slate-400">
          Nenhum KPI encontrado para a combinação de filtros selecionada.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {visibleKpis.map((kpi, idx) => {
            const meta = getStatusMeta(kpi.status);
            const StatusIcon = meta.Icon;
            return (
              <article
                key={`${kpi.nome}-${idx}`}
                className={`${meta.panelClass} flex flex-col justify-between p-3.5 sm:p-5`}
              >
                <div className="space-y-2 sm:space-y-3">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                    <span className="font-mono text-[10px] text-slate-500">
                      {GROUP_LABELS[kpi.grupo] ?? 'Indicador'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] font-semibold whitespace-nowrap shrink-0 sm:text-[11px] ${meta.textClass}`}
                    >
                      <StatusIcon className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <h3 className="text-xs font-medium leading-snug text-slate-300 sm:text-sm">
                    {kpi.nome}
                  </h3>

                  <p className="font-mono text-lg font-bold tracking-tight text-slate-50 tabular sm:text-2xl">
                    {kpi.valor}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] text-slate-400 tabular sm:text-xs">
                    <span className={meta.textClass}>{kpi.variacao}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{kpi.meta}</span>
                  </div>
                </div>

                <p className="mt-3 border-t border-slate-800/80 pt-2.5 text-[11px] leading-relaxed text-slate-400 sm:mt-4 sm:pt-3 sm:text-xs">
                  {kpi.contexto}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
