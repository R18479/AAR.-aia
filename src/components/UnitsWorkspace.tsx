import { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import type {
  DeepUnitAuditResult,
  MetricStatus,
  RadarRiskClass,
  SourcePayload,
  UnitProfile,
} from '../types/analytics';
import { isNonStoreAggregateLabel } from '../utils/csvParser';
import { ActionPlanSection } from './ActionPlanSection';

interface UnitsWorkspaceProps {
  units: UnitProfile[];
  source: SourcePayload;
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string | null) => void;
  completedActionIds: string[];
  onToggleAction: (id: string) => void;
  deepAudits: Record<string, DeepUnitAuditResult>;
  auditingUnitId: string | null;
  auditError: string | null;
  onRunDeepAudit: (unit: UnitProfile) => void;
  onOpenUnitChat: (unit: UnitProfile, initialPrompt?: string) => void;
  isRescanningUnits?: boolean;
  onRescanUnits?: () => void;
}

function getRiskStyle(level: RadarRiskClass) {
  switch (level) {
    case 'CRITICO':
      return {
        label: 'CRÍTICO',
        textClass: 'text-rose-400',
        panelClass: 'hud-panel-critical',
        barClass: 'bg-rose-500',
        strokeColor: '#F43F5E',
      };
    case 'ALTO':
      return {
        label: 'ALTO',
        textClass: 'text-orange-400',
        panelClass: 'hud-panel-amber',
        barClass: 'bg-orange-400',
        strokeColor: '#FB923C',
      };
    case 'MEDIO':
      return {
        label: 'MÉDIO',
        textClass: 'text-amber-300',
        panelClass: 'hud-panel-amber',
        barClass: 'bg-amber-400',
        strokeColor: '#FBBF24',
      };
    default:
      return {
        label: 'BAIXO',
        textClass: 'text-emerald-400',
        panelClass: 'hud-panel',
        barClass: 'bg-emerald-400',
        strokeColor: '#34D399',
      };
  }
}

function getStatusColor(status: MetricStatus) {
  if (status === 'CRITICO') return 'text-rose-400';
  if (status === 'ATENCAO') return 'text-amber-400';
  return 'text-emerald-400';
}

function getStatusIcon(status: MetricStatus) {
  if (status === 'CRITICO') return AlertOctagon;
  if (status === 'ATENCAO') return AlertTriangle;
  return CheckCircle2;
}

export function UnitsWorkspace({
  units,
  source,
  selectedUnitId,
  onSelectUnit,
  completedActionIds,
  onToggleAction,
  deepAudits,
  auditingUnitId,
  auditError,
  onRunDeepAudit,
  onOpenUnitChat,
  isRescanningUnits = false,
  onRescanUnits,
}: UnitsWorkspaceProps) {
  const dashboardUnits = useMemo(
    () => units.filter((u) => u && !isNonStoreAggregateLabel(u.nome)),
    [units]
  );

  const [search, setSearch] = useState('');
  const [riskFilter, setRiskFilter] = useState<'TODOS' | RadarRiskClass>('TODOS');
  const [sortBy, setSortBy] = useState<'RISCO_DESC' | 'RISCO_ASC' | 'NOME'>('RISCO_DESC');
  const [compareMode, setCompareMode] = useState(false);
  const [compareIds, setCompareIds] = useState<[string, string]>(() => [
    dashboardUnits[0]?.id ?? '',
    dashboardUnits[1]?.id ?? '',
  ]);
  const [copiedUnitId, setCopiedUnitId] = useState<string | null>(null);

  // Keep comparator selection strictly synced with the stores present in the active dashboard
  useEffect(() => {
    if (dashboardUnits.length < 2) {
      setCompareMode(false);
      setCompareIds([dashboardUnits[0]?.id ?? '', '']);
      return;
    }

    setCompareIds(([prevA, prevB]) => {
      const validIds = new Set(dashboardUnits.map((u) => u.id));
      const nextA = validIds.has(prevA) ? prevA : dashboardUnits[0].id;
      const fallbackB =
        dashboardUnits.find((u) => u.id !== nextA)?.id ?? dashboardUnits[1].id;
      const nextB =
        validIds.has(prevB) && prevB !== nextA ? prevB : fallbackB;
      return [nextA, nextB];
    });
  }, [dashboardUnits]);

  const selectedUnit = useMemo(
    () => dashboardUnits.find((u) => u.id === selectedUnitId) ?? null,
    [dashboardUnits, selectedUnitId]
  );

  const networkAvgScore = useMemo(() => {
    if (dashboardUnits.length === 0) return 0;
    const sum = dashboardUnits.reduce((acc, u) => acc + Number(u.scoreRisco || 0), 0);
    return Math.round(sum / dashboardUnits.length);
  }, [dashboardUnits]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = dashboardUnits.filter((u) => {
      const matchRisk = riskFilter === 'TODOS' || u.nivelRisco === riskFilter;
      const matchQuery =
        !q ||
        u.nome.toLowerCase().includes(q) ||
        u.codigo.toLowerCase().includes(q) ||
        u.formatoOuRegiao.toLowerCase().includes(q) ||
        u.principalGargalo.toLowerCase().includes(q);
      return matchRisk && matchQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'RISCO_DESC') return b.scoreRisco - a.scoreRisco;
      if (sortBy === 'RISCO_ASC') return a.scoreRisco - b.scoreRisco;
      return a.nome.localeCompare(b.nome, 'pt-BR');
    });
  }, [dashboardUnits, search, riskFilter, sortBy]);

  // Filter raw CSV rows matching the selected unit for transparent inspection
  const unitFilteredRows = useMemo(() => {
    if (!selectedUnit || !source.tabular) return [];
    const nameToken = selectedUnit.nome.toLowerCase().trim();
    const codeToken = selectedUnit.codigo.toLowerCase().trim();
    const hasCode = codeToken && codeToken !== '—' && codeToken !== '-';

    return source.tabular.rows.filter((row) =>
      row.some((cell) => {
        const c = cell.toLowerCase().trim();
        return (
          c === nameToken ||
          (nameToken.length >= 4 && c.includes(nameToken)) ||
          (hasCode && c === codeToken)
        );
      })
    );
  }, [selectedUnit, source.tabular]);

  const handleCopyUnitBrief = async (unit: UnitProfile, deep?: DeepUnitAuditResult) => {
    const lines = [
      `AIA OS — PAUTA INDIVIDUAL DA UNIDADE`,
      `Unidade: ${unit.nome} (${unit.codigo}) | ${unit.formatoOuRegiao}`,
      `Score de Risco: ${unit.scoreRisco}/100 (${unit.nivelRisco})`,
      `Venda: ${unit.vendaTotal} | Perda: ${unit.perdaTotal} (${unit.percentualPerda}) | Ruptura: ${unit.ruptura} | Margem: ${unit.margem}`,
      '',
      `Principal Gargalo: ${unit.principalGargalo}`,
      `Destaque Positivo: ${unit.destaquePositivo}`,
      ...(deep?.pautaGerente ? ['', 'Mensagem ao Gerente:', deep.pautaGerente] : []),
      '',
      'Ações Prioritárias da Unidade:',
      ...(deep?.acoesPrioritarias ?? unit.acoesUnidade).map(
        (a, i) =>
          `${i + 1}. [${a.prioridade}] ${a.acao} — Resp.: ${a.responsavel} (${a.prazo}) | Evidência: ${a.evidencia}`
      ),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedUnitId(unit.id);
      setTimeout(() => setCopiedUnitId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  if (dashboardUnits.length === 0) {
    return (
      <section className="hud-panel p-6 text-center">
        <p className="text-sm text-slate-300">
          Nenhuma loja individual foi identificada neste dashboard.
        </p>
      </section>
    );
  }

  // ==================== INDIVIDUAL UNIT DOSSIER VIEW ====================
  if (selectedUnit) {
    const style = getRiskStyle(selectedUnit.nivelRisco);
    const score = Math.max(0, Math.min(100, Number(selectedUnit.scoreRisco || 0)));
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference - (score / 100) * circumference;
    const deepAudit = deepAudits[selectedUnit.id];
    const isAuditingThis = auditingUnitId === selectedUnit.id;
    const deltaVsNetwork = score - networkAvgScore;

    const unitActions = (
      deepAudit?.acoesPrioritarias?.length
        ? deepAudit.acoesPrioritarias
        : selectedUnit.acoesUnidade
    ).map((a, idx) => ({
      ...a,
      id: `${selectedUnit.id}-${a.id || idx}`,
    }));

    return (
      <section className="space-y-5 sm:space-y-6">
        {/* Top Back + Fast Horizontal Unit Switcher */}
        <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => onSelectUnit(null)}
            className="inline-flex h-10 w-fit items-center gap-2 rounded-xl border border-slate-800 bg-[#070D19] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
          >
            <ArrowLeft className="h-4 w-4 text-cyan-400" aria-hidden="true" />
            <span>Mapa de Unidades ({dashboardUnits.length})</span>
          </button>

          {dashboardUnits.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {dashboardUnits.map((u) => {
                const active = u.id === selectedUnit.id;
                const uStyle = getRiskStyle(u.nivelRisco);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => onSelectUnit(u.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'border-cyan-400/60 bg-cyan-400/15 text-cyan-100'
                        : 'border-slate-800 bg-[#060B16] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="max-w-[130px] truncate">{u.nome}</span>
                    <span className={`font-mono text-[11px] tabular ${uStyle.textClass}`}>
                      {u.scoreRisco}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Unit Dossier Hero Card */}
        <div className={`${style.panelClass} p-4 sm:p-6`}>
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4">
              {/* Circular Score Ring */}
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 92 92"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label={`Score de Risco ${score} de 100`}
                >
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke={style.strokeColor}
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xl font-bold text-slate-50 tabular">
                    {score}
                  </span>
                  <span className="font-mono text-[9px] text-slate-400">
                    RISCO
                  </span>
                </div>
              </div>

              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] text-slate-400">
                  <span className={`font-semibold ${style.textClass}`}>
                    {style.label}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Cód. {selectedUnit.codigo}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedUnit.formatoOuRegiao}</span>
                  {dashboardUnits.length > 1 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular">
                        {deltaVsNetwork > 0
                          ? `+${deltaVsNetwork} pts acima da média do dashboard`
                          : deltaVsNetwork < 0
                            ? `${Math.abs(deltaVsNetwork)} pts abaixo da média do dashboard`
                            : 'Na média das lojas do dashboard'}
                      </span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-xl font-semibold text-slate-50 sm:text-2xl">
                  {selectedUnit.nome}
                </h1>

                <p className="text-xs leading-relaxed text-slate-300 sm:text-sm">
                  <span className="font-semibold text-rose-300">Gargalo: </span>
                  {selectedUnit.principalGargalo}
                </p>
                <p className="text-xs leading-relaxed text-slate-400">
                  <span className="font-semibold text-emerald-300">Destaque: </span>
                  {selectedUnit.destaquePositivo}
                </p>
              </div>
            </div>

            {/* Individual Unit Action Buttons */}
            <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isAuditingThis}
                onClick={() => onRunDeepAudit(selectedUnit)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-amber-400/65 bg-amber-400/12 px-4 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-400/22 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {isAuditingThis ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Auditando Unidade...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {deepAudit ? 'Atualizar Auditoria IA' : 'Auditoria Profunda IA'}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onOpenUnitChat(selectedUnit)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-cyan-400/65 bg-cyan-400/12 px-4 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-400/22 whitespace-nowrap shrink-0"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>Consultar no Chat AIA</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopyUnitBrief(selectedUnit, deepAudit)}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/50 whitespace-nowrap shrink-0"
              >
                {copiedUnitId === selectedUnit.id ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>Pauta Copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-slate-300" aria-hidden="true" />
                    <span>Copiar Pauta Gerente</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Core 5 Financial/Operational Snapshot Strip */}
          <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-4 sm:grid-cols-5">
            {[
              { label: 'Venda Total', val: selectedUnit.vendaTotal, tone: 'text-slate-100' },
              { label: 'Perda (R$)', val: selectedUnit.perdaTotal, tone: 'text-rose-300' },
              { label: '% Perda', val: selectedUnit.percentualPerda, tone: style.textClass },
              { label: 'Ruptura', val: selectedUnit.ruptura, tone: 'text-amber-300' },
              { label: 'Margem', val: selectedUnit.margem, tone: 'text-cyan-200' },
            ].map((item) => (
              <div key={item.label} className="space-y-0.5">
                <p className="font-mono text-[10px] text-slate-400">{item.label}</p>
                <p className={`font-mono text-sm font-bold tabular sm:text-base ${item.tone}`}>
                  {item.val}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Deep Unit Audit Error */}
        {auditError && (
          <div
            role="alert"
            className="hud-panel-critical px-4 py-3 text-xs text-rose-200"
          >
            {auditError}
          </div>
        )}

        {/* Deep Unit Audit Results (when generated) */}
        {deepAudit && (
          <div className="hud-panel-amber space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] font-semibold text-amber-300">
                  Auditoria Individual Profunda — AIA OS
                </p>
                <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                  Dossiê Cirúrgico: {deepAudit.unidadeNome}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleCopyUnitBrief(selectedUnit, deepAudit)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-400/45 bg-amber-400/10 px-3 text-xs font-medium text-amber-200"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copiar Pauta WhatsApp</span>
              </button>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">
              {deepAudit.resumoUnidade}
            </p>

            <div className="grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-4 lg:grid-cols-2">
              <div className="space-y-2">
                <p className="font-mono text-[11px] text-cyan-300">
                  Achados com evidência numérica
                </p>
                <ul className="space-y-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {deepAudit.diagnosticoDetalhado.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400"
                      />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-800 bg-[#060B16] p-4">
                <p className="font-mono text-[11px] text-amber-300">
                  Pauta pronta para o Gerente da Unidade
                </p>
                <p className="whitespace-pre-line text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {deepAudit.pautaGerente}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Unit KPIs + Unit Critical Categories */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Unit KPIs */}
          <div className="space-y-3 lg:col-span-7">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Indicadores da Unidade
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {selectedUnit.kpisUnidade.map((kpi, idx) => {
                const Icon = getStatusIcon(kpi.status);
                const statusTone = getStatusColor(kpi.status);
                return (
                  <article key={`${kpi.nome}-${idx}`} className="hud-panel p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-medium text-slate-300">
                        {kpi.nome}
                      </h3>
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${statusTone}`}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-2 font-mono text-lg font-bold text-slate-50 tabular sm:text-xl">
                      {kpi.valor}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-400 tabular">
                      <span className={statusTone}>{kpi.variacao}</span> · {kpi.meta}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Unit Categories Breakdown */}
          <div className="space-y-3 lg:col-span-5">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Setores & Categorias na Unidade
            </h2>
            <div className="hud-panel divide-y divide-slate-800/80">
              {selectedUnit.categoriasCriticas.length === 0 ? (
                <p className="p-4 text-xs text-slate-400">
                  Sem detalhamento por categoria informado para esta unidade.
                </p>
              ) : (
                selectedUnit.categoriasCriticas.map((cat, idx) => {
                  const statusTone = getStatusColor(cat.status);
                  return (
                    <div
                      key={`${cat.categoria}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100 truncate">
                          {cat.categoria}
                        </p>
                        <p className={`font-mono text-[11px] ${statusTone}`}>
                          {cat.status}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular shrink-0">
                        <p className="text-sm font-semibold text-slate-100">
                          {cat.percentual}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {cat.valorPerda}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Unit Action Plan Checklist */}
        <ActionPlanSection
          actions={unitActions}
          completedIds={completedActionIds}
          onToggleAction={onToggleAction}
        />

        {/* Filtered Raw Rows for this Unit (when CSV/tabular) */}
        {source.tabular && unitFilteredRows.length > 0 && (
          <div className="hud-panel overflow-hidden">
            <div className="border-b border-slate-800/80 px-4 py-3.5 sm:px-5">
              <h2 className="font-display text-sm font-semibold text-slate-100 sm:text-base">
                Registros Brutos Filtrados — {selectedUnit.nome} ({unitFilteredRows.length})
              </h2>
            </div>
            <div className="max-h-72 overflow-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[#060B16]">
                  <tr className="border-b border-slate-800 font-mono text-slate-400">
                    {source.tabular.headers.map((h, i) => (
                      <th key={i} className="px-3 py-2.5 font-medium whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {unitFilteredRows.map((row, rIdx) => (
                    <tr key={rIdx} className="h-9 hover:bg-cyan-400/[0.03]">
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className="px-3 py-2 font-mono text-slate-200 whitespace-nowrap tabular"
                        >
                          {cell || '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    );
  }

  // ==================== MULTI-UNIT NETWORK MAP & COMPARATOR ====================
  const unitA =
    dashboardUnits.find((u) => u.id === compareIds[0]) ?? dashboardUnits[0];
  const unitB =
    dashboardUnits.find((u) => u.id === compareIds[1] && u.id !== unitA?.id) ??
    dashboardUnits.find((u) => u.id !== unitA?.id) ??
    null;

  const handleSelectUnitA = (nextId: string) => {
    if (nextId === unitB?.id && unitA) {
      setCompareIds([nextId, unitA.id]);
      return;
    }
    setCompareIds([nextId, unitB?.id ?? '']);
  };

  const handleSelectUnitB = (nextId: string) => {
    if (nextId === unitA?.id && unitB) {
      setCompareIds([unitB.id, nextId]);
      return;
    }
    setCompareIds([unitA?.id ?? '', nextId]);
  };

  const tierCounts = {
    CRITICO: dashboardUnits.filter((u) => u.nivelRisco === 'CRITICO').length,
    ALTO: dashboardUnits.filter((u) => u.nivelRisco === 'ALTO').length,
    MEDIO: dashboardUnits.filter((u) => u.nivelRisco === 'MEDIO').length,
    BAIXO: dashboardUnits.filter((u) => u.nivelRisco === 'BAIXO').length,
  };

  return (
    <section className="space-y-5 sm:space-y-6">
      {/* Multi-Unit Network Summary Header */}
      <div className="hud-panel p-4 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-cyan-400 tabular">
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>{dashboardUnits.length} lojas informadas no dashboard</span>
              <span aria-hidden="true">·</span>
              <span>Score médio: {networkAvgScore}/100</span>
            </div>
            <h1 className="font-display text-xl font-semibold text-slate-50 sm:text-2xl">
              Mapa de Unidades & Consulta Individual
            </h1>
            <p className="text-xs text-slate-400 sm:text-sm">
              Toque em qualquer loja informada neste dashboard para abrir o dossiê individual, rodar auditoria profunda ou consultar o Sentinela LP exclusivo da unidade.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
            {onRescanUnits && (
              <button
                type="button"
                disabled={isRescanningUnits}
                onClick={onRescanUnits}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 disabled:opacity-55 whitespace-nowrap shrink-0"
              >
                <RefreshCw
                  className={`h-4 w-4 text-cyan-400 ${isRescanningUnits ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isRescanningUnits
                    ? 'Varrendo todas as páginas...'
                    : 'Varredura Completa de Unidades'}
                </span>
              </button>
            )}

            {dashboardUnits.length >= 2 && (
              <button
                type="button"
                onClick={() => setCompareMode((v) => !v)}
                className={`inline-flex h-11 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  compareMode
                    ? 'border-amber-400 bg-amber-400/18 text-amber-100'
                    : 'border-cyan-400/50 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20'
                }`}
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                <span>{compareMode ? 'Fechar Comparador 1x1' : 'Comparar Lojas 1x1'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Network Distribution Strip */}
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-slate-800/80 pt-4 font-mono tabular">
          {[
            { label: 'Crítico', count: tierCounts.CRITICO, color: 'text-rose-400' },
            { label: 'Alto', count: tierCounts.ALTO, color: 'text-orange-400' },
            { label: 'Médio', count: tierCounts.MEDIO, color: 'text-amber-300' },
            { label: 'Baixo', count: tierCounts.BAIXO, color: 'text-emerald-400' },
          ].map((t) => (
            <div key={t.label} className="rounded-xl border border-slate-800/80 bg-[#060B16] px-3 py-2 text-center">
              <p className={`text-lg font-bold ${t.color}`}>{t.count}</p>
              <p className="text-[10px] text-slate-400">{t.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Head-to-Head 1v1 Unit Comparator (Strictly stores from current dashboard) */}
      {compareMode && dashboardUnits.length >= 2 && unitA && unitB && (
        <div className="hud-panel-amber space-y-4 p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Comparativo entre Lojas ({dashboardUnits.length} lojas do dashboard)
              </h2>
              <p className="text-xs text-slate-400">
                Somente as lojas informadas no dashboard atual — compare risco, perdas, ruptura e margem lado a lado
              </p>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenUnitChat(
                  unitA,
                  `Compare exclusivamente "${unitA.nome}" contra "${unitB.nome}" usando somente os números informados neste dashboard, destacando diferenças de perdas, ruptura, margem e a ação imediata do turno.`
                )
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-cyan-400/50 bg-cyan-400/10 px-3.5 text-xs font-medium text-cyan-200 whitespace-nowrap shrink-0"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Comparar no Sentinela LP</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <select
              aria-label="Selecionar Loja A do dashboard"
              value={unitA.id}
              onChange={(e) => handleSelectUnitA(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-[#060B16] px-3 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none sm:text-sm"
            >
              {dashboardUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} ({u.scoreRisco}/100)
                </option>
              ))}
            </select>
            <select
              aria-label="Selecionar Loja B do dashboard"
              value={unitB.id}
              onChange={(e) => handleSelectUnitB(e.target.value)}
              className="h-11 rounded-xl border border-slate-700 bg-[#060B16] px-3 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none sm:text-sm"
            >
              {dashboardUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} ({u.scoreRisco}/100)
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#060B16]">
            {[
              {
                label: 'Score de Risco',
                a: `${unitA.scoreRisco}/100 (${unitA.nivelRisco})`,
                b: `${unitB.scoreRisco}/100 (${unitB.nivelRisco})`,
              },
              { label: 'Venda Total', a: unitA.vendaTotal, b: unitB.vendaTotal },
              { label: 'Perda (R$)', a: unitA.perdaTotal, b: unitB.perdaTotal },
              { label: '% Perda', a: unitA.percentualPerda, b: unitB.percentualPerda },
              { label: 'Ruptura', a: unitA.ruptura, b: unitB.ruptura },
              { label: 'Margem', a: unitA.margem, b: unitB.margem },
              {
                label: 'Principal Gargalo',
                a: unitA.principalGargalo,
                b: unitB.principalGargalo,
              },
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-12 gap-2 px-3 py-3 text-xs">
                <div className="col-span-12 font-mono text-[10px] text-slate-500 sm:col-span-3 sm:text-xs">
                  {row.label}
                </div>
                <div className="col-span-6 font-mono text-cyan-200 tabular sm:col-span-4">
                  {row.a}
                </div>
                <div className="col-span-6 text-right font-mono text-amber-200 tabular sm:col-span-5 sm:text-left">
                  {row.b}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search + Risk Filter + Sort Controls */}
      <div className="no-print flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar unidade, código ou região..."
            className="h-11 w-full rounded-xl border border-slate-800 bg-[#070D19] pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-slate-800 bg-[#070D19] p-1 no-scrollbar">
            {(
              [
                { id: 'TODOS', label: 'Todas' },
                { id: 'CRITICO', label: 'Crítico' },
                { id: 'ALTO', label: 'Alto' },
                { id: 'MEDIO', label: 'Médio' },
                { id: 'BAIXO', label: 'Baixo' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRiskFilter(tab.id)}
                className={`h-9 rounded-lg px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  riskFilter === tab.id
                    ? 'border border-cyan-400/45 bg-cyan-400/15 text-cyan-200'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-800 bg-[#070D19] px-3">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <select
              aria-label="Ordenar unidades"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'RISCO_DESC' | 'RISCO_ASC' | 'NOME')
              }
              className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none"
            >
              <option value="RISCO_DESC" className="bg-[#070D19]">
                Maior Risco
              </option>
              <option value="RISCO_ASC" className="bg-[#070D19]">
                Menor Risco
              </option>
              <option value="NOME" className="bg-[#070D19]">
                Ordem A–Z
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Heatmap Cards Grid of All Mapped Units */}
      {filteredUnits.length === 0 ? (
        <div className="hud-panel px-5 py-10 text-center text-sm text-slate-400">
          Nenhuma unidade encontrada para o filtro aplicado.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredUnits.map((unit) => {
            const style = getRiskStyle(unit.nivelRisco);
            const score = Math.max(0, Math.min(100, Number(unit.scoreRisco || 0)));
            return (
              <article
                key={unit.id}
                className={`${style.panelClass} flex flex-col justify-between p-4 transition-transform duration-150 hover:-translate-y-0.5 sm:p-5`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-slate-400 truncate">
                        Cód. {unit.codigo} · {unit.formatoOuRegiao}
                      </p>
                      <h2 className="mt-0.5 font-display text-base font-semibold text-slate-50 truncate">
                        {unit.nome}
                      </h2>
                    </div>

                    <div className="text-right font-mono tabular shrink-0">
                      <p className={`text-lg font-bold leading-none ${style.textClass}`}>
                        {score}
                        <span className="text-[11px] font-normal text-slate-500">
                          /100
                        </span>
                      </p>
                      <p className={`mt-1 text-[10px] font-semibold ${style.textClass}`}>
                        {style.label}
                      </p>
                    </div>
                  </div>

                  {/* Risk exposure bar */}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                    <div
                      className={`h-full rounded-full ${style.barClass}`}
                      style={{ width: `${score}%` }}
                    />
                  </div>

                  {/* Key unit figures */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-800/80 bg-[#060B16]/90 p-2.5 font-mono tabular">
                    <div>
                      <p className="text-[10px] text-slate-500">Venda</p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-100 truncate">
                        {unit.vendaTotal}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">Perda</p>
                      <p className="mt-0.5 text-xs font-semibold text-rose-300 truncate">
                        {unit.perdaTotal}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-500">% Quebra</p>
                      <p className={`mt-0.5 text-xs font-semibold truncate ${style.textClass}`}>
                        {unit.percentualPerda}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300 line-clamp-2">
                    <ShieldAlert
                      className={`mr-1 inline h-3.5 w-3.5 align-text-bottom ${style.textClass}`}
                      aria-hidden="true"
                    />
                    {unit.principalGargalo}
                  </p>
                </div>

                {/* Touch-ready footer actions */}
                <div className="mt-4 flex items-center gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectUnit(unit.id)}
                    className="h-10 flex-1 rounded-xl border border-cyan-400/55 bg-cyan-400/12 px-3 text-xs font-semibold text-cyan-100 transition-colors hover:bg-cyan-400/22 active:scale-[0.99]"
                  >
                    Abrir Unidade
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenUnitChat(unit)}
                    aria-label={`Consultar ${unit.nome} no Chat AIA`}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-[#060B16] text-cyan-300 transition-colors hover:border-cyan-400/60"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
