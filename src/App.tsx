import { useCallback, useState } from 'react';
import { ActionPlanSection } from './components/ActionPlanSection';
import { AnalysisSkeleton } from './components/AnalysisSkeleton';
import { ContextualChat } from './components/ContextualChat';
import { DiagnosticsSection } from './components/DiagnosticsSection';
import { KpiSection } from './components/KpiSection';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MobileSessionsSheet } from './components/MobileSessionsSheet';
import { RiskRadarSection } from './components/RiskRadarSection';
import { SessionSidebar } from './components/SessionSidebar';
import { SourceInspector } from './components/SourceInspector';
import { TopBar, type NavTab } from './components/TopBar';
import { UnitQuickStrip } from './components/UnitQuickStrip';
import { UnitsWorkspace } from './components/UnitsWorkspace';
import { UploadIntake } from './components/UploadIntake';
import type { RetailSamplePreset } from './data/sampleDatasets';
import type {
  AnalysisResult,
  AnalysisSession,
  ChatMessage,
  DeepUnitAuditResult,
  RadarRiskClass,
  SourcePayload,
  UnitProfile,
} from './types/analytics';
import { isNonStoreAggregateLabel, parseTabularText } from './utils/csvParser';

function nowTimeFormatted(): string {
  return new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo selecionado.'));
    reader.readAsDataURL(file);
  });
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler a planilha selecionada.'));
    reader.readAsText(file, 'utf-8');
  });
}

function buildPreviousBaseSummary(session: AnalysisSession | null): string | undefined {
  if (!session) return undefined;
  const kpiLines = session.analysis.kpis
    .map((k) => `${k.nome}: ${k.valor} (${k.status})`)
    .join('; ');
  return `Arquivo anterior: ${session.source.fileName} (${session.createdAt})
Painel: ${session.analysis.tituloPainel}
Score de Risco anterior: ${session.analysis.radarRisco?.scoreGeral ?? 'N/A'}/100 (${session.analysis.radarRisco?.classificacao ?? session.analysis.nivelRiscoGeral})
KPIs anteriores: ${kpiLines}`;
}

function extractRawRowsForUnit(source: SourcePayload, unit: UnitProfile): string {
  if (!source.tabular) return '';
  const nameToken = unit.nome.toLowerCase().trim();
  const codeToken = unit.codigo.toLowerCase().trim();
  const hasCode = codeToken && codeToken !== '—' && codeToken !== '-';

  const matched = source.tabular.rows.filter((row) =>
    row.some((cell) => {
      const c = cell.toLowerCase().trim();
      return (
        c === nameToken ||
        (nameToken.length >= 4 && c.includes(nameToken)) ||
        (hasCode && c === codeToken)
      );
    })
  );

  if (matched.length === 0) return '';
  return [
    source.tabular.headers.join(' | '),
    ...matched.slice(0, 60).map((r) => r.join(' | ')),
  ].join('\n');
}

function normalizeUnitKey(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function slugifyUnit(name: string, index: number): string {
  const base = normalizeUnitKey(name).replace(/\s+/g, '-');
  return base || `unidade-${index + 1}`;
}

function estimateRiskFromLossPct(pctStr?: string): {
  score: number;
  nivel: RadarRiskClass;
} {
  if (!pctStr) return { score: 45, nivel: 'MEDIO' };
  const numeric = Number(
    pctStr.replace('%', '').replace(/\./g, '').replace(',', '.').trim()
  );
  if (!Number.isFinite(numeric)) return { score: 45, nivel: 'MEDIO' };
  if (numeric >= 4.5) return { score: 82, nivel: 'CRITICO' };
  if (numeric >= 2.8) return { score: 64, nivel: 'ALTO' };
  if (numeric >= 1.6) return { score: 42, nivel: 'MEDIO' };
  return { score: 22, nivel: 'BAIXO' };
}

function mergeUnitsWithDeterministicCsv(
  aiUnits: UnitProfile[],
  source: SourcePayload
): UnitProfile[] {
  // Always discard non-store aggregate/total pseudo-units
  const cleanAiUnits = aiUnits.filter(
    (u) => u && typeof u.nome === 'string' && !isNonStoreAggregateLabel(u.nome)
  );

  const detected = (source.tabular?.detectedUnits ?? []).filter(
    (d) => d && !isNonStoreAggregateLabel(d.nome)
  );

  // If this is a tabular file with explicit store rows, STRICTLY whitelist against
  // the exact stores present in the dashboard so no external/invented store can appear.
  if (detected.length > 0) {
    const allowedNameKeys = new Set(detected.map((d) => normalizeUnitKey(d.nome)));
    const allowedCodeKeys = new Set(
      detected
        .map((d) => normalizeUnitKey(d.codigo))
        .filter((c) => c && c !== 'nao informado')
    );

    const matchedAi: UnitProfile[] = [];
    const seenKeys = new Set<string>();

    for (const u of cleanAiUnits) {
      const nameKey = normalizeUnitKey(u.nome);
      const codeKey = normalizeUnitKey(u.codigo || '');
      const matchesDetected =
        allowedNameKeys.has(nameKey) ||
        (codeKey.length > 0 && allowedCodeKeys.has(codeKey)) ||
        detected.some((d) => {
          const dk = normalizeUnitKey(d.nome);
          return (
            dk.length >= 4 &&
            nameKey.length >= 4 &&
            (dk.includes(nameKey) || nameKey.includes(dk))
          );
        });

      if (!matchesDetected || seenKeys.has(nameKey)) continue;
      seenKeys.add(nameKey);
      matchedAi.push(u);
    }

    const result = [...matchedAi];

    for (let i = 0; i < detected.length; i++) {
      const det = detected[i];
      const key = normalizeUnitKey(det.nome);
      const codeKey = normalizeUnitKey(det.codigo);
      const alreadyPresent = result.some((u) => {
        const uk = normalizeUnitKey(u.nome);
        const uCode = normalizeUnitKey(u.codigo || '');
        return (
          uk === key ||
          (codeKey.length > 0 && uCode === codeKey) ||
          (key.length >= 4 && uk.length >= 4 && (uk.includes(key) || key.includes(uk)))
        );
      });
      if (alreadyPresent) continue;

      const est = estimateRiskFromLossPct(det.percentualPerda);
      result.push({
        id: slugifyUnit(det.nome, result.length),
        nome: det.nome,
        codigo: det.codigo || '—',
        formatoOuRegiao: det.formatoOuRegiao || 'Não informado',
        scoreRisco: est.score,
        nivelRisco: est.nivel,
        vendaTotal: det.vendaTotal || 'Não informado',
        perdaTotal: det.perdaTotal || 'Não informado',
        percentualPerda: det.percentualPerda || 'Não informado',
        ruptura: det.ruptura || 'Não informado',
        margem: det.margem || 'Não informado',
        destaquePositivo: `${det.rowCount} registro(s) consolidados da planilha original.`,
        principalGargalo:
          det.percentualPerda
            ? `Índice de perda apurado em ${det.percentualPerda} — clique em Auditoria Profunda IA para diagnóstico completo.`
            : 'Clique em Auditoria Profunda IA para diagnóstico detalhado desta unidade.',
        kpisUnidade: [
          ...(det.vendaTotal
            ? [
                {
                  nome: 'Venda Total',
                  valor: det.vendaTotal,
                  variacao: 'Consolidado CSV',
                  meta: 'Não informada',
                  status: 'NORMAL' as const,
                },
              ]
            : []),
          ...(det.perdaTotal
            ? [
                {
                  nome: 'Perda Total',
                  valor: det.perdaTotal,
                  variacao: det.percentualPerda || '—',
                  meta: 'Ref. varejo',
                  status:
                    est.nivel === 'CRITICO'
                      ? ('CRITICO' as const)
                      : est.nivel === 'ALTO'
                        ? ('ATENCAO' as const)
                        : ('NORMAL' as const),
                },
              ]
            : []),
        ],
        categoriasCriticas: [],
        acoesUnidade: [
          {
            id: `auto-${i + 1}`,
            prioridade: est.nivel === 'CRITICO' ? 'IMEDIATA' : 'TURNO',
            problema: `Unidade ${det.nome} requer conferência detalhada de indicadores.`,
            evidencia: det.summaryLine.replace(/^-\s*/, ''),
            acao: `Executar Auditoria Profunda IA e validar inventário rotativo e quebra na unidade ${det.nome}.`,
            responsavel: 'Gerente de Unidade / Prevenção de Perdas',
            prazo: 'Neste turno',
            impactoEsperado: 'Confirmar desvios e proteger margem líquida da filial.',
          },
        ],
      });
    }

    return result;
  }

  // For PDFs/images (no tabular ground truth), return sanitized unique dashboard units
  const uniqueByKey = new Map<string, UnitProfile>();
  for (const u of cleanAiUnits) {
    const key = normalizeUnitKey(u.nome);
    if (!key || uniqueByKey.has(key)) continue;
    uniqueByKey.set(key, u);
  }
  return Array.from(uniqueByKey.values());
}

function mergeNewUnits(
  current: UnitProfile[],
  incoming: UnitProfile[]
): UnitProfile[] {
  const byKey = new Map<string, UnitProfile>();
  for (const u of current) {
    if (!u || isNonStoreAggregateLabel(u.nome)) continue;
    byKey.set(normalizeUnitKey(u.nome), u);
  }
  for (const u of incoming) {
    if (!u || isNonStoreAggregateLabel(u.nome)) continue;
    const key = normalizeUnitKey(u.nome);
    if (!key) continue;
    if (!byKey.has(key)) {
      byKey.set(key, u);
    }
  }
  return Array.from(byKey.values());
}

export default function App() {
  const [sessions, setSessions] = useState<AnalysisSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('painel');
  const [showIntake, setShowIntake] = useState(true);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [chatUnitScopeId, setChatUnitScopeId] = useState<string | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [pendingSource, setPendingSource] = useState<SourcePayload | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [auditingUnitId, setAuditingUnitId] = useState<string | null>(null);
  const [unitAuditError, setUnitAuditError] = useState<string | null>(null);
  const [isRescanningUnits, setIsRescanningUnits] = useState(false);

  const [isChatSending, setIsChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? null;

  const activeUnits = activeSession?.analysis.unidades ?? [];
  const activeChatUnit =
    activeUnits.find((u) => u.id === chatUnitScopeId) ?? null;

  const runAnalysis = useCallback(
    async (source: SourcePayload, customFocus: string) => {
      setIsAnalyzing(true);
      setPendingSource(source);
      setAnalysisError(null);
      setShowIntake(false);
      setActiveTab('painel');
      setSelectedUnitId(null);
      setChatUnitScopeId(null);
      setUnitAuditError(null);

      try {
        const latestPrior = sessions[0] ?? null;
        const previousSessionSummary = buildPreviousBaseSummary(latestPrior);

        const body =
          source.mode === 'image' || source.mode === 'pdf'
            ? {
                mode: source.mode,
                fileName: source.fileName,
                mimeType: source.mimeType,
                base64Data: source.base64Data,
                customFocus,
                previousSessionSummary,
              }
            : {
                mode: 'tabular',
                fileName: source.fileName,
                csvSummary: source.tabular?.summaryText ?? '',
                sampleRowsText: source.tabular?.sampleCsvText ?? '',
                rowCount: source.tabular?.totalRows ?? 0,
                columnCount: source.tabular?.totalColumns ?? 0,
                customFocus,
                previousSessionSummary,
              };

        const response = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(
            data?.error || 'Não foi possível concluir a análise pelo AIA OS.'
          );
        }

        const result = data.analysis as AnalysisResult;
        const rawAiUnits = Array.isArray(result.unidades) ? result.unidades : [];
        const completeUnits = mergeUnitsWithDeterministicCsv(rawAiUnits, source);

        const newSessionId = `session-${Date.now()}`;
        const newSession: AnalysisSession = {
          id: newSessionId,
          createdAt: nowTimeFormatted(),
          source,
          analysis: {
            ...result,
            unidades: completeUnits,
          },
          completedActionIds: [],
          chatHistory: [],
          deepUnitAudits: {},
        };

        setSessions((prev) => [newSession, ...prev]);
        setActiveSessionId(newSession.id);
        setChatError(null);

        // Auto background exhaustive sweep for PDFs/Images if Pass 1 mapped <= 2 units
        // or fewer units than validacaoDados.lojasIdentificadas
        const identifiedStoresCount =
          result.validacaoDados?.lojasIdentificadas?.length ?? 0;
        const shouldAutoSweep =
          (source.mode === 'pdf' || source.mode === 'image') &&
          (completeUnits.length <= 2 ||
            identifiedStoresCount > completeUnits.length);

        if (shouldAutoSweep) {
          setIsRescanningUnits(true);
          fetch('/api/map-units', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mode: source.mode,
              fileName: source.fileName,
              mediaPayload:
                source.base64Data && source.mimeType
                  ? { mimeType: source.mimeType, base64Data: source.base64Data }
                  : undefined,
              existingUnitNames: completeUnits.map((u) => u.nome),
            }),
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((sweepData) => {
              if (sweepData && Array.isArray(sweepData.unidades) && sweepData.unidades.length > 0) {
                setSessions((prev) =>
                  prev.map((s) =>
                    s.id === newSessionId
                      ? {
                          ...s,
                          analysis: {
                            ...s.analysis,
                            unidades: mergeNewUnits(
                              s.analysis.unidades,
                              sweepData.unidades as UnitProfile[]
                            ),
                          },
                        }
                      : s
                  )
                );
              }
            })
            .catch(() => {
              // Silent fallback; user can still click manual rescan button
            })
            .finally(() => {
              setIsRescanningUnits(false);
            });
        }
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Erro inesperado durante a análise.';
        setAnalysisError(msg);
        setShowIntake(true);
      } finally {
        setIsAnalyzing(false);
        setPendingSource(null);
      }
    },
    [sessions]
  );

  const handleFileSelected = useCallback(
    async (file: File, customFocus: string) => {
      setAnalysisError(null);
      const lower = file.name.toLowerCase();
      const isImage =
        file.type.startsWith('image/') ||
        /\.(png|jpg|jpeg|webp)$/i.test(lower);
      const isPdf =
        file.type === 'application/pdf' || /\.pdf$/i.test(lower);

      try {
        if (isImage) {
          const dataUrl = await readFileAsDataUrl(file);
          const commaIndex = dataUrl.indexOf(',');
          const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
          const mimeType =
            file.type ||
            (lower.endsWith('.webp')
              ? 'image/webp'
              : lower.endsWith('.png')
                ? 'image/png'
                : 'image/jpeg');

          const source: SourcePayload = {
            mode: 'image',
            fileName: file.name,
            fileSizeBytes: file.size,
            uploadedAt: nowTimeFormatted(),
            mimeType,
            imageDataUrl: dataUrl,
            base64Data,
          };
          await runAnalysis(source, customFocus);
        } else if (isPdf) {
          const dataUrl = await readFileAsDataUrl(file);
          const commaIndex = dataUrl.indexOf(',');
          const base64Data = commaIndex >= 0 ? dataUrl.slice(commaIndex + 1) : dataUrl;
          const pdfObjectUrl = URL.createObjectURL(file);

          const source: SourcePayload = {
            mode: 'pdf',
            fileName: file.name,
            fileSizeBytes: file.size,
            uploadedAt: nowTimeFormatted(),
            mimeType: 'application/pdf',
            pdfObjectUrl,
            base64Data,
          };
          await runAnalysis(source, customFocus);
        } else {
          const rawText = await readFileAsText(file);
          const parsed = parseTabularText(rawText);
          const source: SourcePayload = {
            mode: 'tabular',
            fileName: file.name,
            fileSizeBytes: file.size,
            uploadedAt: nowTimeFormatted(),
            tabular: parsed,
          };
          await runAnalysis(source, customFocus);
        }
      } catch (err) {
        setAnalysisError(
          err instanceof Error
            ? err.message
            : 'Não foi possível ler o arquivo selecionado.'
        );
      }
    },
    [runAnalysis]
  );

  const handlePasteTabular = useCallback(
    async (rawText: string, fileName: string, customFocus: string) => {
      setAnalysisError(null);
      try {
        const parsed = parseTabularText(rawText);
        const source: SourcePayload = {
          mode: 'tabular',
          fileName,
          fileSizeBytes: new Blob([rawText]).size,
          uploadedAt: nowTimeFormatted(),
          tabular: parsed,
        };
        await runAnalysis(source, customFocus);
      } catch (err) {
        setAnalysisError(
          err instanceof Error
            ? err.message
            : 'Não foi possível interpretar a tabela colada.'
        );
      }
    },
    [runAnalysis]
  );

  const handleSelectPreset = useCallback(
    async (preset: RetailSamplePreset, customFocus = '') => {
      await handlePasteTabular(preset.csvContent, preset.fileName, customFocus);
    },
    [handlePasteTabular]
  );

  const handleToggleAction = (actionId: string) => {
    if (!activeSession) return;
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== activeSession.id) return session;
        const exists = session.completedActionIds.includes(actionId);
        return {
          ...session,
          completedActionIds: exists
            ? session.completedActionIds.filter((id) => id !== actionId)
            : [...session.completedActionIds, actionId],
        };
      })
    );
  };

  const handleRunDeepUnitAudit = useCallback(
    async (unit: UnitProfile) => {
      if (!activeSession || auditingUnitId) return;
      setAuditingUnitId(unit.id);
      setUnitAuditError(null);
      const targetSessionId = activeSession.id;

      try {
        const unitRawRows = extractRawRowsForUnit(activeSession.source, unit);
        const analysisSummary = `Painel: ${activeSession.analysis.tituloPainel}\nScore Rede: ${activeSession.analysis.radarRisco?.scoreGeral ?? 0}/100\nResumo: ${activeSession.analysis.resumoExecutivo}`;

        const mediaPayload =
          (activeSession.source.mode === 'image' ||
            activeSession.source.mode === 'pdf') &&
          activeSession.source.base64Data &&
          activeSession.source.mimeType
            ? {
                mimeType: activeSession.source.mimeType,
                base64Data: activeSession.source.base64Data,
              }
            : undefined;

        const response = await fetch('/api/unit-audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            unit,
            analysisSummary,
            unitRawRows,
            mediaPayload,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(
            data?.error || 'Não foi possível concluir a auditoria individual.'
          );
        }

        const audit = data.audit as DeepUnitAuditResult;
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  deepUnitAudits: {
                    ...s.deepUnitAudits,
                    [unit.id]: audit,
                  },
                }
              : s
          )
        );
      } catch (err) {
        setUnitAuditError(
          err instanceof Error
            ? err.message
            : 'Erro ao executar auditoria profunda da unidade.'
        );
      } finally {
        setAuditingUnitId(null);
      }
    },
    [activeSession, auditingUnitId]
  );

  const handleSendChatMessage = useCallback(
    async (text: string, overrideUnitScope?: UnitProfile | null) => {
      if (!activeSession || isChatSending) return;
      setChatError(null);

      const effectiveUnit =
        overrideUnitScope !== undefined ? overrideUnitScope : activeChatUnit;

      const userMsg: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: nowTimeFormatted(),
        unitScope: effectiveUnit?.nome,
      };

      const targetSessionId = activeSession.id;
      const priorHistory = activeSession.chatHistory.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? { ...s, chatHistory: [...s.chatHistory, userMsg] }
            : s
        )
      );
      setIsChatSending(true);

      try {
        const unitRowsHint = effectiveUnit
          ? extractRawRowsForUnit(activeSession.source, effectiveUnit)
          : '';

        const sourceContext =
          activeSession.source.mode === 'tabular' && activeSession.source.tabular
            ? `Arquivo: ${activeSession.source.fileName}\nEstatísticas:\n${activeSession.source.tabular.summaryText}\n\n${
                unitRowsHint
                  ? `Registros filtrados de ${effectiveUnit?.nome}:\n${unitRowsHint}`
                  : `Amostra:\n${activeSession.source.tabular.sampleCsvText}`
              }`
            : activeSession.source.mode === 'pdf'
              ? `Documento PDF operacional enviado: ${activeSession.source.fileName} (${(activeSession.source.fileSizeBytes / 1024).toFixed(0)} KB)`
              : `Imagem de dashboard enviada: ${activeSession.source.fileName}`;

        const mediaPayload =
          (activeSession.source.mode === 'image' ||
            activeSession.source.mode === 'pdf') &&
          activeSession.source.base64Data &&
          activeSession.source.mimeType
            ? {
                mimeType: activeSession.source.mimeType,
                base64Data: activeSession.source.base64Data,
              }
            : undefined;

        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            analysis: activeSession.analysis,
            sourceContext,
            mediaPayload,
            history: priorHistory,
            message: text,
            unitScope: effectiveUnit?.nome,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Erro ao responder pergunta no chat.');
        }

        const modelMsg: ChatMessage = {
          id: `msg-m-${Date.now()}`,
          role: 'model',
          text: String(data.reply || ''),
          timestamp: nowTimeFormatted(),
          unitScope: effectiveUnit?.nome,
        };

        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? { ...s, chatHistory: [...s.chatHistory, modelMsg] }
              : s
          )
        );
      } catch (err) {
        setChatError(
          err instanceof Error ? err.message : 'Erro ao consultar o AIA OS.'
        );
      } finally {
        setIsChatSending(false);
      }
    },
    [activeSession, isChatSending, activeChatUnit]
  );

  const handleClearChat = () => {
    if (!activeSession) return;
    setChatError(null);
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id ? { ...s, chatHistory: [] } : s
      )
    );
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const target = prev.find((s) => s.id === id);
      if (target?.source.pdfObjectUrl) {
        URL.revokeObjectURL(target.source.pdfObjectUrl);
      }
      const next = prev.filter((s) => s.id !== id);
      if (activeSessionId === id) {
        const fallback = next[0] ?? null;
        setActiveSessionId(fallback ? fallback.id : null);
        setSelectedUnitId(null);
        setChatUnitScopeId(null);
        if (!fallback) setShowIntake(true);
      }
      return next;
    });
  };

  const handleAskFromDiagnostic = (prompt: string) => {
    setActiveTab('chat');
    void handleSendChatMessage(prompt);
  };

  const handleRescanAllUnits = useCallback(async () => {
    if (!activeSession || isRescanningUnits) return;
    setIsRescanningUnits(true);
    setUnitAuditError(null);
    const targetSessionId = activeSession.id;

    try {
      const mediaPayload =
        (activeSession.source.mode === 'image' ||
          activeSession.source.mode === 'pdf') &&
        activeSession.source.base64Data &&
        activeSession.source.mimeType
          ? {
              mimeType: activeSession.source.mimeType,
              base64Data: activeSession.source.base64Data,
            }
          : undefined;

      const response = await fetch('/api/map-units', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: activeSession.source.mode,
          fileName: activeSession.source.fileName,
          mediaPayload,
          csvSummary: activeSession.source.tabular?.summaryText,
          sampleRowsText: activeSession.source.tabular?.sampleCsvText,
          existingUnitNames: activeSession.analysis.unidades.map((u) => u.nome),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Não foi possível reescanear as unidades.');
      }

      const swept = Array.isArray(data.unidades)
        ? (data.unidades as UnitProfile[])
        : [];
      setSessions((prev) =>
        prev.map((s) =>
          s.id === targetSessionId
            ? {
                ...s,
                analysis: {
                  ...s.analysis,
                  unidades: mergeUnitsWithDeterministicCsv(
                    mergeNewUnits(s.analysis.unidades, swept),
                    s.source
                  ),
                },
              }
            : s
        )
      );
    } catch (err) {
      setUnitAuditError(
        err instanceof Error
          ? err.message
          : 'Erro ao varrer todas as unidades do documento.'
      );
    } finally {
      setIsRescanningUnits(false);
    }
  }, [activeSession, isRescanningUnits]);

  const handleOpenUnitChat = (unit: UnitProfile, initialPrompt?: string) => {
    setChatUnitScopeId(unit.id);
    setActiveTab('chat');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (initialPrompt) {
      void handleSendChatMessage(initialPrompt, unit);
    }
  };

  const hasActiveAnalysis = Boolean(activeSession) && !showIntake;
  const pendingActionsCount = activeSession
    ? activeSession.analysis.planoAcao.filter(
        (a) => !activeSession.completedActionIds.includes(a.id)
      ).length
    : 0;

  return (
    <div className="hud-canvas flex min-h-screen flex-col text-slate-100">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setShowIntake(false);
          setActiveTab(tab);
        }}
        onNewAnalysis={() => {
          setAnalysisError(null);
          setShowIntake(true);
          setActiveTab('painel');
        }}
        hasActiveAnalysis={hasActiveAnalysis}
        unitsCount={activeUnits.length}
      />

      <div className="mx-auto flex w-full max-w-[1440px] flex-1">
        {/* Desktop Sidebar */}
        {(sessions.length > 0 || isAnalyzing) && !showIntake && (
          <SessionSidebar
            sessions={sessions}
            activeSessionId={activeSessionId}
            onSelectSession={(id) => {
              setActiveSessionId(id);
              setSelectedUnitId(null);
              setChatUnitScopeId(null);
              setShowIntake(false);
              setChatError(null);
            }}
            onDeleteSession={handleDeleteSession}
            onSelectPreset={(preset) => void handleSelectPreset(preset)}
            isAnalyzing={isAnalyzing}
          />
        )}

        {/* Main Workspace Canvas */}
        <main
          className={`min-w-0 flex-1 px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8 ${
            hasActiveAnalysis ? 'pb-24 md:pb-8' : 'pb-8'
          }`}
        >
          {isAnalyzing ? (
            <AnalysisSkeleton pendingSource={pendingSource} />
          ) : showIntake || !activeSession ? (
            <UploadIntake
              onFileSelected={handleFileSelected}
              onPasteTabular={handlePasteTabular}
              onSelectPreset={handleSelectPreset}
              isAnalyzing={isAnalyzing}
              error={analysisError}
              hasPreviousBase={sessions.length > 0}
            />
          ) : (
            <div className="space-y-6 sm:space-y-8">
              {activeTab === 'painel' && (
                <>
                  <KpiSection
                    analysis={activeSession.analysis}
                    source={activeSession.source}
                    sessionsCount={sessions.length}
                    onOpenMobileHistory={() => setMobileHistoryOpen(true)}
                  />

                  <UnitQuickStrip
                    units={activeUnits}
                    onInspectUnit={(unitId) => {
                      setSelectedUnitId(unitId);
                      setActiveTab('unidades');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onOpenAllUnits={() => {
                      setSelectedUnitId(null);
                      setActiveTab('unidades');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />

                  <RiskRadarSection analysis={activeSession.analysis} compact />

                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start xl:gap-8">
                    <div className="space-y-6 sm:space-y-8 xl:col-span-7">
                      <DiagnosticsSection
                        diagnostics={activeSession.analysis.diagnosticos}
                        onAskAboutDiagnostic={handleAskFromDiagnostic}
                      />
                      <ActionPlanSection
                        actions={activeSession.analysis.planoAcao}
                        completedIds={activeSession.completedActionIds}
                        onToggleAction={handleToggleAction}
                      />
                      <SourceInspector source={activeSession.source} />
                    </div>

                    <div className="hidden xl:sticky xl:top-24 xl:col-span-5 xl:block">
                      <ContextualChat
                        messages={activeSession.chatHistory}
                        suggestedQuestions={
                          activeSession.analysis.perguntasSugeridas
                        }
                        units={activeUnits}
                        activeUnitScope={activeChatUnit}
                        onChangeUnitScope={setChatUnitScopeId}
                        isSending={isChatSending}
                        error={chatError}
                        onSendMessage={(txt) => void handleSendChatMessage(txt)}
                        onClearChat={handleClearChat}
                        compact
                      />
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'unidades' && (
                <UnitsWorkspace
                  key={activeSession.id}
                  units={activeUnits}
                  source={activeSession.source}
                  selectedUnitId={selectedUnitId}
                  onSelectUnit={(id) => {
                    setSelectedUnitId(id);
                    setUnitAuditError(null);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  completedActionIds={activeSession.completedActionIds}
                  onToggleAction={handleToggleAction}
                  deepAudits={activeSession.deepUnitAudits}
                  auditingUnitId={auditingUnitId}
                  auditError={unitAuditError}
                  onRunDeepAudit={(u) => void handleRunDeepUnitAudit(u)}
                  onOpenUnitChat={handleOpenUnitChat}
                  isRescanningUnits={isRescanningUnits}
                  onRescanUnits={() => void handleRescanAllUnits()}
                />
              )}

              {activeTab === 'radar' && (
                <div className="space-y-6 sm:space-y-8">
                  <RiskRadarSection analysis={activeSession.analysis} />
                  <DiagnosticsSection
                    diagnostics={activeSession.analysis.diagnosticos}
                    onAskAboutDiagnostic={handleAskFromDiagnostic}
                  />
                  <SourceInspector source={activeSession.source} />
                </div>
              )}

              {activeTab === 'plano' && (
                <ActionPlanSection
                  actions={activeSession.analysis.planoAcao}
                  completedIds={activeSession.completedActionIds}
                  onToggleAction={handleToggleAction}
                />
              )}

              {activeTab === 'chat' && (
                <div className="mx-auto max-w-4xl">
                  <ContextualChat
                    messages={activeSession.chatHistory}
                    suggestedQuestions={
                      activeSession.analysis.perguntasSugeridas
                    }
                    units={activeUnits}
                    activeUnitScope={activeChatUnit}
                    onChangeUnitScope={setChatUnitScopeId}
                    isSending={isChatSending}
                    error={chatError}
                    onSendMessage={(txt) => void handleSendChatMessage(txt)}
                    onClearChat={handleClearChat}
                  />
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Ergonomic Thumb-Zone Mobile Bottom Tab Bar */}
      {hasActiveAnalysis && (
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          unitsCount={activeUnits.length}
          pendingActionsCount={pendingActionsCount}
        />
      )}

      {/* Mobile Slide-Up Sessions Drawer */}
      <MobileSessionsSheet
        open={mobileHistoryOpen}
        onClose={() => setMobileHistoryOpen(false)}
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          setSelectedUnitId(null);
          setChatUnitScopeId(null);
          setShowIntake(false);
          setChatError(null);
        }}
        onDeleteSession={handleDeleteSession}
        onSelectPreset={(preset) => void handleSelectPreset(preset)}
        isAnalyzing={isAnalyzing}
      />
    </div>
  );
}
