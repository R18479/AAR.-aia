import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ClipboardPaste,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { RETAIL_SAMPLE_PRESETS, type RetailSamplePreset } from '../data/sampleDatasets';

interface UploadIntakeProps {
  onFileSelected: (file: File, customFocus: string) => void;
  onPasteTabular: (rawText: string, fileName: string, customFocus: string) => void;
  onSelectPreset: (preset: RetailSamplePreset, customFocus: string) => void;
  isAnalyzing: boolean;
  error: string | null;
  hasPreviousBase: boolean;
}

export function UploadIntake({
  onFileSelected,
  onPasteTabular,
  onSelectPreset,
  isAnalyzing,
  error,
  hasPreviousBase,
}: UploadIntakeProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [customFocus, setCustomFocus] = useState('');
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const handleGlobalPaste = (event: ClipboardEvent) => {
      if (isAnalyzing) return;
      const target = event.target as HTMLElement | null;
      const isTextField =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/') || item.type === 'application/pdf') {
          const blob = item.getAsFile();
          if (blob) {
            event.preventDefault();
            const isPdf = item.type === 'application/pdf';
            const ext = isPdf ? 'pdf' : item.type.split('/')[1] || 'png';
            const prefix = isPdf ? 'relatorio_pdf' : 'print_dashboard';
            const pastedFile = new File(
              [blob],
              `${prefix}_${new Date().toTimeString().slice(0, 5).replace(':', 'h')}.${ext}`,
              { type: item.type }
            );
            setLocalError(null);
            onFileSelected(pastedFile, customFocus);
            return;
          }
        }
      }

      if (!isTextField) {
        const text = event.clipboardData?.getData('text/plain') || '';
        if (
          text.includes('\n') &&
          (text.includes('\t') || text.includes(';') || text.includes(','))
        ) {
          event.preventDefault();
          setLocalError(null);
          onPasteTabular(text, 'dados_colados_planilha.tsv', customFocus);
        }
      }
    };

    window.addEventListener('paste', handleGlobalPaste);
    return () => window.removeEventListener('paste', handleGlobalPaste);
  }, [customFocus, isAnalyzing, onFileSelected, onPasteTabular]);

  const validateAndSubmitFile = (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isImage =
      file.type.startsWith('image/') ||
      /\.(png|jpg|jpeg|webp)$/i.test(lowerName);
    const isPdf =
      file.type === 'application/pdf' || /\.pdf$/i.test(lowerName);
    const isTabular =
      /\.(csv|tsv|txt)$/i.test(lowerName) ||
      file.type === 'text/csv' ||
      file.type === 'text/plain' ||
      file.type === 'text/tab-separated-values';

    if (!isImage && !isPdf && !isTabular) {
      setLocalError(
        'Formato não suportado. Envie um PDF, imagem (PNG, JPG, WEBP) ou planilha (CSV, TSV, TXT).'
      );
      return;
    }

    const maxBytes = isPdf ? 20 * 1024 * 1024 : 15 * 1024 * 1024;
    if (file.size > maxBytes) {
      setLocalError(
        `Arquivo acima de ${isPdf ? '20 MB' : '15 MB'}. Reduza o tamanho ou divida o relatório.`
      );
      return;
    }

    setLocalError(null);
    onFileSelected(file, customFocus);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (isAnalyzing) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSubmitFile(file);
    }
  };

  const handleSubmitPastedTable = () => {
    if (!pastedText.trim()) {
      setLocalError(
        'Cole o conteúdo copiado do LibreOffice Calc, Excel ou CSV antes de analisar.'
      );
      return;
    }
    setLocalError(null);
    onPasteTabular(pastedText, 'recorte_planilha_colado.csv', customFocus);
  };

  const combinedError = localError || error;

  return (
    <section className="mx-auto w-full max-w-[1280px] space-y-6 pb-8 sm:space-y-8">
      {/* AIA OS Initialization Hero */}
      <div className="space-y-3 border-b border-slate-800/80 pb-5 sm:pb-6">
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-cyan-400">
          <span>AIA OS V1.0</span>
          <span aria-hidden="true">·</span>
          <span>Dados Antes de Opiniões</span>
          <span aria-hidden="true">·</span>
          <span>Prevenção de Perdas & Varejo</span>
        </div>
        <h1 className="max-w-3xl font-display text-2xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
          Inteligência analítica para dashboards, PDFs e planilhas de loja
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400 sm:text-base">
          AIA OS V1.0 inicializado. Aguardando dashboard, relatório PDF ou planilha para validação
          de integridade, motor de KPIs, radar de risco (0–100) e plano executivo.
        </p>

        {hasPreviousBase && (
          <div className="inline-flex items-center gap-2 pt-1 font-mono text-xs text-amber-300">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Base anterior em memória: o próximo arquivo será comparado automaticamente.
            </span>
          </div>
        )}
      </div>

      {combinedError && (
        <div
          role="alert"
          className="hud-panel-critical flex items-start justify-between gap-4 px-4 py-4 text-sm text-rose-200 sm:px-5"
        >
          <div>
            <p className="font-semibold text-rose-300">Falha ao processar entrada</p>
            <p className="mt-1 text-rose-100/90">{combinedError}</p>
          </div>
          <button
            type="button"
            onClick={() => setLocalError(null)}
            className="min-h-[36px] px-2 font-mono text-xs text-rose-300 underline hover:text-white whitespace-nowrap shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Mobile-first stacked / Desktop 2-column intake */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch lg:gap-6">
        {/* Left: Multimodal Dropzone + Mobile Big Touch Button + Focus */}
        <div className="hud-panel flex flex-col justify-between p-4 sm:p-6 lg:col-span-7">
          <div className="space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                Enviar PDF, print ou planilha
              </h2>
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-400/10 hover:text-amber-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap shrink-0"
              >
                <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showPasteBox ? 'Voltar ao upload' : 'Colar tabela (Calc/Excel)'}</span>
              </button>
            </div>

            {!showPasteBox ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isAnalyzing && fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !isAnalyzing) {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Selecionar ou arrastar documento PDF, imagem de dashboard ou arquivo CSV"
                className={`group flex min-h-[200px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-7 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 sm:min-h-[225px] sm:px-6 ${
                  isDragging
                    ? 'border-cyan-400 bg-cyan-400/10'
                    : 'border-cyan-500/35 bg-[#060B16]/90 hover:border-cyan-400/75 hover:bg-cyan-950/20'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf,.pdf,image/png,image/jpeg,image/webp,.csv,.tsv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) validateAndSubmitFile(file);
                    e.target.value = '';
                  }}
                />
                <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/40 bg-cyan-400/12 text-cyan-300 transition-transform duration-150 group-hover:scale-105">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="font-display text-sm font-semibold text-slate-100 sm:text-base">
                  Toque para escolher arquivo, arraste ou cole (Ctrl+V)
                </p>
                <p className="mt-1.5 font-mono text-[11px] text-slate-400 sm:text-xs">
                  PDF até 20 MB · PNG/JPG/WEBP · CSV/TSV/TXT
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                    PDFs multipágina
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    Prints BI / ERP
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    Calc / Excel
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label
                  htmlFor="paste-tabular"
                  className="block text-xs text-slate-400"
                >
                  Cole células copiadas do LibreOffice Calc, Excel ou CSV (TAB, ponto e vírgula ou vírgula):
                </label>
                <textarea
                  id="paste-tabular"
                  rows={6}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Setor;Venda_RS;Quebra_%;Meta_%&#10;FLV;18450,00;8,70%;4,50%&#10;Açougue;54200,00;4,60%;2,20%"
                  className="w-full rounded-xl border border-slate-700 bg-[#060B16] p-3 font-mono text-xs text-slate-100 placeholder:text-slate-600 focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={handleSubmitPastedTable}
                  className="h-12 w-full rounded-xl border border-cyan-400 bg-cyan-400/15 px-5 text-sm font-semibold text-cyan-100 transition-all hover:bg-cyan-400/25 active:scale-[0.99] disabled:opacity-50 sm:w-auto"
                >
                  Analisar Tabela Colada
                </button>
              </div>
            )}
          </div>

          {/* Optional Focus Input */}
          <div className="mt-5 border-t border-slate-800/90 pt-4">
            <label
              htmlFor="custom-focus"
              className="block text-xs font-medium text-slate-300"
            >
              Direcionamento da auditoria (opcional)
            </label>
            <input
              id="custom-focus"
              type="text"
              value={customFocus}
              onChange={(e) => setCustomFocus(e.target.value)}
              placeholder="Ex.: Auditar quebra FLV, comparar lojas ou focar em ruptura curva A"
              className="mt-2 h-11 w-full rounded-xl border border-slate-800 bg-[#060B16] px-3.5 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-400/70 focus:outline-none"
            />
          </div>
        </div>

        {/* Right: 1-Click Realistic Retail Datasets */}
        <div className="hud-panel-amber flex flex-col justify-between p-4 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100 sm:text-lg">
                Bases prontas para teste
              </h2>
              <span className="font-mono text-xs text-amber-400">1 toque</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
              Execute o pipeline completo de 8 módulos do AIA OS com recortes reais de supermercado e atacarejo.
            </p>

            <div className="mt-4 divide-y divide-slate-800/80 border-y border-slate-800/80">
              {RETAIL_SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => onSelectPreset(preset, customFocus)}
                  className="group flex min-h-[68px] w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-amber-400/[0.04] active:bg-amber-400/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-50"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-100 group-hover:text-amber-200">
                      {preset.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">{preset.subtitle}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 truncate">
                      {preset.fileName}
                    </p>
                  </div>
                  <span className="inline-flex h-10 items-center gap-1 rounded-xl border border-amber-400/40 px-3 text-xs font-medium text-amber-300 transition-colors group-hover:border-amber-300 group-hover:bg-amber-400/10 whitespace-nowrap shrink-0">
                    Analisar
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 text-xs leading-relaxed text-slate-400">
            <span className="font-semibold text-slate-300">Controle de qualidade AIA:</span> nenhum
            número é inventado ou alterado; dados ausentes são sinalizados no Validador.
          </div>
        </div>
      </div>
    </section>
  );
}
