import {
  AlertOctagon,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  GitCompareArrows,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import type {
  AnalysisResult,
  RadarRiskClass,
  ValidationStatus,
} from '../types/analytics';

interface RiskRadarSectionProps {
  analysis: AnalysisResult;
  compact?: boolean;
}

function getRadarStyle(level: RadarRiskClass) {
  switch (level) {
    case 'CRITICO':
      return {
        label: 'CRÍTICO',
        textClass: 'text-rose-400',
        barClass: 'bg-rose-500',
        strokeColor: '#F43F5E',
      };
    case 'ALTO':
      return {
        label: 'ALTO',
        textClass: 'text-orange-400',
        barClass: 'bg-orange-400',
        strokeColor: '#FB923C',
      };
    case 'MEDIO':
      return {
        label: 'MÉDIO',
        textClass: 'text-amber-300',
        barClass: 'bg-amber-400',
        strokeColor: '#FBBF24',
      };
    default:
      return {
        label: 'BAIXO',
        textClass: 'text-emerald-400',
        barClass: 'bg-emerald-400',
        strokeColor: '#34D399',
      };
  }
}

function getValidationPresentation(status: ValidationStatus) {
  switch (status) {
    case 'APROVADO':
      return {
        label: 'Dados Aprovados',
        textClass: 'text-emerald-300',
        Icon: ShieldCheck,
      };
    case 'ALERTA_REVISAO':
      return {
        label: 'Alerta de Revisão',
        textClass: 'text-amber-300',
        Icon: AlertTriangle,
      };
    default:
      return {
        label: 'Dados Insuficientes',
        textClass: 'text-rose-300',
        Icon: AlertOctagon,
      };
  }
}

export function RiskRadarSection({
  analysis,
  compact = false,
}: RiskRadarSectionProps) {
  const { radarRisco, validacaoDados, ranking, analiseEstatistica } = analysis;

  const score = Math.max(0, Math.min(100, Number(radarRisco?.scoreGeral ?? 0)));
  const radarStyle = getRadarStyle(radarRisco?.classificacao ?? 'MEDIO');
  const valMeta = getValidationPresentation(
    validacaoDados?.status ?? 'APROVADO'
  );
  const ValIcon = valMeta.Icon;

  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <section className="space-y-5 sm:space-y-6">
      {/* Row 1: Radar de Risco (0-100) + Validador de Dados */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Module 05: Risk Radar Score + 5 Dimensions */}
        <div className="hud-panel p-4 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                Radar de Risco
              </h2>
              <p className="text-xs text-slate-400">
                Score consolidado (0–100) por dimensão operacional
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${radarStyle.textClass}`}
            >
              <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              <span>{radarStyle.label}</span>
            </span>
          </div>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
            {/* Circular SVG Risk Score Gauge */}
            <div className="flex shrink-0 items-center gap-4 sm:flex-col sm:justify-center sm:gap-2">
              <div className="relative flex h-28 w-28 items-center justify-center">
                <svg
                  viewBox="0 0 108 108"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label={`Score de Risco ${score} de 100`}
                >
                  <circle
                    cx="54"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke={radarStyle.strokeColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl font-bold text-slate-50 tabular">
                    {score}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">
                    de 100
                  </span>
                </div>
              </div>
              <div className="space-y-0.5 sm:text-center">
                <p className="font-mono text-xs font-semibold text-slate-200">
                  Exposição Geral
                </p>
                <p className="text-xs text-slate-400">
                  Classificação:{' '}
                  <span className={`font-semibold ${radarStyle.textClass}`}>
                    {radarStyle.label}
                  </span>
                </p>
              </div>
            </div>

            {/* 5 Dimensions Bars */}
            <div className="min-w-0 flex-1 space-y-3">
              {(radarRisco?.dimensoes ?? []).map((dim, idx) => {
                const dimStyle = getRadarStyle(dim.nivel);
                const dimScore = Math.max(0, Math.min(100, Number(dim.score ?? 0)));
                return (
                  <div key={`${dim.nome}-${idx}`} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-200 truncate">
                        {dim.nome}
                      </span>
                      <div className="flex items-center gap-2 font-mono tabular shrink-0">
                        <span className={`text-[11px] font-semibold ${dimStyle.textClass}`}>
                          {dimStyle.label}
                        </span>
                        <span className="text-slate-200">{dimScore}/100</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
                      <div
                        className={`h-full rounded-full ${dimStyle.barClass}`}
                        style={{ width: `${dimScore}%` }}
                      />
                    </div>
                    {!compact && (
                      <p className="text-[11px] leading-snug text-slate-400">
                        {dim.evidencia}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Module 02: Data Validator */}
        <div className="hud-panel flex flex-col justify-between p-4 sm:p-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                Validador de Dados
              </h2>
              <span className="font-mono text-xs font-semibold text-cyan-300 tabular">
                Confiança: {validacaoDados?.nivelConfianca ?? 0}%
              </span>
            </div>

            <div className="flex items-center gap-2.5 border-y border-slate-800/80 py-3 text-sm">
              <ValIcon
                className={`h-4 w-4 shrink-0 ${valMeta.textClass}`}
                aria-hidden="true"
              />
              <span className={`font-semibold ${valMeta.textClass}`}>
                {valMeta.label}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-xs text-slate-400">
                Auditoria de leitura e integridade
              </span>
            </div>

            {/* Recognized Stores & Categories */}
            <div className="space-y-2.5 text-xs">
              <div>
                <p className="font-mono text-[11px] text-slate-400">
                  Lojas / Unidades identificadas
                </p>
                <p className="mt-0.5 text-slate-200">
                  {validacaoDados?.lojasIdentificadas?.length
                    ? validacaoDados.lojasIdentificadas.join(' · ')
                    : 'Não especificado no documento'}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] text-slate-400">
                  Setores / Categorias reconhecidos
                </p>
                <p className="mt-0.5 text-slate-200">
                  {validacaoDados?.categoriasIdentificadas?.length
                    ? validacaoDados.categoriasIdentificadas.join(' · ')
                    : 'Não especificado no documento'}
                </p>
              </div>
            </div>

            {/* Reading Warnings / Limitations */}
            <div className="space-y-1.5 border-t border-slate-800/80 pt-3">
              <p className="font-mono text-[11px] text-amber-300/90">
                Ressalvas e limitações da base
              </p>
              {validacaoDados?.alertasLeitura?.length ? (
                <ul className="space-y-1 text-xs text-slate-300">
                  {validacaoDados.alertasLeitura.map((alerta, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400"
                      />
                      <span>{alerta}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-emerald-300/90">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Nenhuma inconsistência ou dado ilegível detectado na leitura.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Ranking + Motor Estatístico */}
      {!compact && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Ranking */}
          <div className="hud-panel p-4 sm:p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                  Ranking de Exposição e Perdas
                </h2>
                <p className="text-xs text-slate-400">
                  Entidades com maior representatividade no documento
                </p>
              </div>
              <BarChart3 className="h-4 w-4 text-cyan-400 shrink-0" aria-hidden="true" />
            </div>

            {ranking?.length ? (
              <div className="mt-4 divide-y divide-slate-800/80 border-t border-slate-800/80">
                {ranking.map((item) => {
                  const rStyle = getRadarStyle(item.nivelRisco);
                  return (
                    <div
                      key={`${item.posicao}-${item.entidade}`}
                      className="flex items-center justify-between gap-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#060B16] font-mono text-xs font-semibold text-cyan-300 tabular">
                          {item.posicao}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-100 truncate">
                            {item.entidade}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400 truncate">
                            {item.tipo} · {item.indicadorPrincipal}
                          </p>
                        </div>
                      </div>

                      <div className="text-right font-mono tabular shrink-0">
                        <p className="text-sm font-semibold text-slate-100">
                          {item.valor}
                        </p>
                        <p className={`text-[11px] ${rStyle.textClass}`}>
                          {item.representatividade}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-400">
                O arquivo não possui entidades comparáveis suficientes para ranking.
              </p>
            )}
          </div>

          {/* Module 04: Statistical Engine */}
          <div className="hud-panel p-4 sm:p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                  Motor Estatístico
                </h2>
                <p className="text-xs text-slate-400">
                  Interpretação pura de padrões, concentração e anomalias
                </p>
              </div>
              <TrendingUp className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="mt-4 space-y-4 border-t border-slate-800/80 pt-4 text-xs sm:text-sm">
              <div>
                <p className="font-mono text-[11px] text-amber-300">
                  Concentração de perdas e desvios
                </p>
                <p className="mt-1 leading-relaxed text-slate-200">
                  {analiseEstatistica?.concentracaoPerdas}
                </p>
              </div>

              {analiseEstatistica?.padroes?.length > 0 && (
                <div>
                  <p className="font-mono text-[11px] text-cyan-300">
                    Padrões e variações detectados
                  </p>
                  <ul className="mt-1.5 space-y-1.5 text-slate-300">
                    {analiseEstatistica.padroes.map((p, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400"
                        />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analiseEstatistica?.anomalias?.length > 0 && (
                <div>
                  <p className="font-mono text-[11px] text-rose-300">
                    Anomalias numéricas (outliers)
                  </p>
                  <ul className="mt-1.5 space-y-1.5 text-slate-300">
                    {analiseEstatistica.anomalias.map((a, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400"
                        />
                        <span>{a}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {analiseEstatistica?.comparacaoBaseAnterior && (
                <div className="border-t border-slate-800/80 pt-3">
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                    <GitCompareArrows className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    <span>Comparação com base anterior</span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    {analiseEstatistica.comparacaoBaseAnterior}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
