export type RiskLevel = 'CRITICO' | 'ATENCAO' | 'ESTAVEL';
export type RadarRiskClass = 'CRITICO' | 'ALTO' | 'MEDIO' | 'BAIXO';
export type MetricStatus = 'CRITICO' | 'ATENCAO' | 'NORMAL';
export type KpiGroup = 'FINANCEIRO' | 'OPERACIONAL' | 'PERDAS';
export type ActionPriority = 'IMEDIATA' | 'TURNO' | 'CURTO_PRAZO';
export type ValidationStatus =
  | 'APROVADO'
  | 'ALERTA_REVISAO'
  | 'DADOS_INSUFICIENTES';

export interface DataValidation {
  status: ValidationStatus;
  nivelConfianca: number;
  alertasLeitura: string[];
  lojasIdentificadas: string[];
  categoriasIdentificadas: string[];
}

export interface KpiItem {
  nome: string;
  valor: string;
  variacao: string;
  meta: string;
  status: MetricStatus;
  grupo: KpiGroup;
  contexto: string;
}

export interface RankingItem {
  posicao: number;
  entidade: string;
  tipo: 'LOJA' | 'CATEGORIA' | 'SETOR' | 'SKU';
  indicadorPrincipal: string;
  valor: string;
  representatividade: string;
  nivelRisco: RadarRiskClass;
}

export interface StatisticalAnalysis {
  padroes: string[];
  concentracaoPerdas: string;
  anomalias: string[];
  comparacaoBaseAnterior: string;
}

export interface RiskDimension {
  nome: string;
  score: number;
  nivel: RadarRiskClass;
  evidencia: string;
}

export interface RiskRadar {
  scoreGeral: number;
  classificacao: RadarRiskClass;
  dimensoes: RiskDimension[];
}

export interface DiagnosticItem {
  area: string;
  severidade: MetricStatus;
  titulo: string;
  causaProvavel: string;
  impactoEstimado: string;
}

export interface ActionItem {
  id: string;
  prioridade: ActionPriority;
  problema: string;
  evidencia: string;
  acao: string;
  responsavel: string;
  prazo: string;
  impactoEsperado: string;
}

export interface UnitKpi {
  nome: string;
  valor: string;
  variacao: string;
  meta: string;
  status: MetricStatus;
}

export interface UnitCategoryExposure {
  categoria: string;
  valorPerda: string;
  percentual: string;
  status: MetricStatus;
}

export interface UnitProfile {
  id: string;
  nome: string;
  codigo: string;
  formatoOuRegiao: string;
  scoreRisco: number;
  nivelRisco: RadarRiskClass;
  vendaTotal: string;
  perdaTotal: string;
  percentualPerda: string;
  ruptura: string;
  margem: string;
  destaquePositivo: string;
  principalGargalo: string;
  kpisUnidade: UnitKpi[];
  categoriasCriticas: UnitCategoryExposure[];
  acoesUnidade: ActionItem[];
}

export interface DeepUnitAuditResult {
  unidadeNome: string;
  resumoUnidade: string;
  diagnosticoDetalhado: string[];
  pautaGerente: string;
  acoesPrioritarias: ActionItem[];
  alertasEspecificos: string[];
}

export interface AnalysisResult {
  tituloPainel: string;
  resumoExecutivo: string;
  conclusaoGerencial: string;
  nivelRiscoGeral: RiskLevel;
  validacaoDados: DataValidation;
  kpis: KpiItem[];
  ranking: RankingItem[];
  analiseEstatistica: StatisticalAnalysis;
  radarRisco: RiskRadar;
  unidades: UnitProfile[];
  diagnosticos: DiagnosticItem[];
  planoAcao: ActionItem[];
  perguntasSugeridas: string[];
}

export interface NumericColumnStat {
  column: string;
  count: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
  isCurrency: boolean;
  isPercentage: boolean;
}

export interface DetectedUnitSummary {
  nome: string;
  codigo: string;
  formatoOuRegiao: string;
  rowCount: number;
  vendaTotal?: string;
  perdaTotal?: string;
  percentualPerda?: string;
  ruptura?: string;
  margem?: string;
  summaryLine: string;
}

export interface ParsedTabularData {
  headers: string[];
  rows: string[][];
  totalRows: number;
  totalColumns: number;
  delimiter: string;
  numericStats: NumericColumnStat[];
  detectedUnits: DetectedUnitSummary[];
  unitColumnName: string | null;
  summaryText: string;
  sampleCsvText: string;
}

export interface SourcePayload {
  mode: 'image' | 'pdf' | 'tabular';
  fileName: string;
  fileSizeBytes: number;
  uploadedAt: string;
  mimeType?: string;
  imageDataUrl?: string;
  pdfObjectUrl?: string;
  base64Data?: string;
  tabular?: ParsedTabularData;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  unitScope?: string;
}

export interface AnalysisSession {
  id: string;
  createdAt: string;
  source: SourcePayload;
  analysis: AnalysisResult;
  completedActionIds: string[];
  chatHistory: ChatMessage[];
  deepUnitAudits: Record<string, DeepUnitAuditResult>;
}
