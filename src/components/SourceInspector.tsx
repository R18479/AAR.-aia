import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Download, Maximize2, Search, X } from 'lucide-react';
import type { SourcePayload } from '../types/analytics';
import { formatStatNumber } from '../utils/csvParser';

interface SourceInspectorProps {
  source: SourcePayload;
}

export function SourceInspector({ source }: SourceInspectorProps) {
  const [expanded, setExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomModalOpen, setZoomModalOpen] = useState(false);

  const filteredRows = useMemo(() => {
    if (!source.tabular) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return source.tabular.rows;
    return source.tabular.rows.filter((row) =>
      row.some((cell) => cell.toLowerCase().includes(q))
    );
  }, [source.tabular, searchQuery]);

  const numericColumnNames = useMemo(() => {
    return new Set((source.tabular?.numericStats ?? []).map((s) => s.column));
  }, [source.tabular]);

  return (
    <section className="space-y-4">
      <div className="hud-panel">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-cyan-400/[0.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400"
        >
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              {source.mode === 'image'
                ? 'Visualização do Print / Dashboard Original'
                : source.mode === 'pdf'
                  ? 'Visualização do Relatório PDF Original'
                  : 'Base Tabular & Estatísticas Calculadas'}
            </h2>
            <p className="mt-0.5 font-mono text-xs text-slate-400 tabular">
              {source.fileName}
              {source.tabular
                ? ` · ${source.tabular.totalRows} registros · ${source.tabular.totalColumns} colunas · ${source.tabular.numericStats.length} métricas numéricas`
                : ` · ${(source.fileSizeBytes / 1024).toFixed(0)} KB`}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 whitespace-nowrap shrink-0">
            <span>{expanded ? 'Recolher' : 'Inspecionar Fonte'}</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
        </button>

        {expanded && (
          <div className="border-t border-slate-800/90 p-5 space-y-5">
            {source.mode === 'image' && source.imageDataUrl ? (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setZoomModalOpen(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-cyan-400/40 px-3.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ampliar Imagem</span>
                  </button>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#050810]">
                  <img
                    src={source.imageDataUrl}
                    alt={`Dashboard enviado: ${source.fileName}`}
                    className="max-h-[460px] w-full object-contain"
                  />
                </div>
              </div>
            ) : source.mode === 'pdf' && source.pdfObjectUrl ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <a
                    href={source.pdfObjectUrl}
                    download={source.fileName}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-[#060B16] px-3.5 text-xs font-medium text-slate-200 hover:border-amber-400/60 hover:text-amber-200"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                    <span>Baixar PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => setZoomModalOpen(true)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-cyan-400/40 px-3.5 text-xs font-medium text-cyan-200 hover:bg-cyan-400/10"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Expandir PDF</span>
                  </button>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#050810]">
                  <iframe
                    src={`${source.pdfObjectUrl}#toolbar=1&navpanes=0`}
                    title={`Prévia do PDF ${source.fileName}`}
                    className="h-[480px] w-full bg-slate-950"
                  />
                </div>
              </div>
            ) : source.tabular ? (
              <>
                {/* Automated Front-End Column Statistics */}
                {source.tabular.numericStats.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="font-mono text-xs font-semibold text-amber-300">
                      Estatísticas Agregadas ({source.tabular.totalRows} linhas)
                    </h3>
                    <div className="overflow-x-auto border border-slate-800">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 bg-[#070D19] font-mono text-slate-400">
                            <th className="px-3 py-2.5 font-medium">Coluna</th>
                            <th className="px-3 py-2.5 text-right font-medium">Soma</th>
                            <th className="px-3 py-2.5 text-right font-medium">Média</th>
                            <th className="px-3 py-2.5 text-right font-medium">Mínimo</th>
                            <th className="px-3 py-2.5 text-right font-medium">Máximo</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70 font-mono tabular">
                          {source.tabular.numericStats.map((stat) => {
                            const fmt = (n: number) =>
                              formatStatNumber(n, {
                                isCurrency: stat.isCurrency,
                                isPercentage: stat.isPercentage,
                              });
                            return (
                              <tr
                                key={stat.column}
                                className="h-9 transition-colors hover:bg-cyan-400/[0.03]"
                              >
                                <td className="px-3 py-2 font-sans font-medium text-slate-200">
                                  {stat.column}
                                </td>
                                <td className="px-3 py-2 text-right text-cyan-200">
                                  {stat.isPercentage ? '—' : fmt(stat.sum)}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-200">
                                  {fmt(stat.avg)}
                                </td>
                                <td className="px-3 py-2 text-right text-slate-400">
                                  {fmt(stat.min)}
                                </td>
                                <td className="px-3 py-2 text-right text-amber-300">
                                  {fmt(stat.max)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Searchable Raw Data Preview Table */}
                <div className="space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="font-mono text-xs font-semibold text-cyan-300">
                      Registros da Planilha ({filteredRows.length} de {source.tabular.totalRows})
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filtrar setor, SKU ou produto..."
                        className="h-10 w-full rounded-xl border border-slate-700 bg-[#060B16] pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="max-h-80 overflow-auto border border-slate-800">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-[#070D19]">
                        <tr className="border-b border-slate-800 font-mono text-slate-400">
                          {source.tabular.headers.map((header, idx) => (
                            <th
                              key={`${header}-${idx}`}
                              className={`px-3 py-2.5 font-medium whitespace-nowrap ${
                                numericColumnNames.has(header) ? 'text-right' : 'text-left'
                              }`}
                            >
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {filteredRows.slice(0, 100).map((row, rowIdx) => (
                          <tr
                            key={rowIdx}
                            className="h-9 transition-colors hover:bg-cyan-400/[0.03]"
                          >
                            {row.map((cell, cellIdx) => {
                              const header = source.tabular?.headers[cellIdx] ?? '';
                              const isNum = numericColumnNames.has(header);
                              return (
                                <td
                                  key={cellIdx}
                                  className={`px-3 py-2 whitespace-nowrap ${
                                    isNum
                                      ? 'text-right font-mono text-slate-200 tabular'
                                      : 'text-left text-slate-300'
                                  }`}
                                >
                                  {cell || '—'}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>

      {/* Image or PDF Zoom Lightbox */}
      {zoomModalOpen && (source.imageDataUrl || source.pdfObjectUrl) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Visualização ampliada do arquivo"
          onClick={() => setZoomModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[88vh] w-[92vw] max-w-6xl flex-col border border-cyan-400/50 bg-[#060B14] p-3"
          >
            <div className="mb-2 flex items-center justify-between gap-4 border-b border-slate-800 pb-2">
              <span className="font-mono text-xs text-slate-300 truncate">
                {source.fileName}
              </span>
              <button
                type="button"
                onClick={() => setZoomModalOpen(false)}
                aria-label="Fechar ampliação"
                className="flex h-8 w-8 shrink-0 items-center justify-center border border-slate-700 bg-[#0B1322] text-slate-200 hover:border-cyan-400 hover:text-cyan-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-1 items-center justify-center overflow-hidden">
              {source.mode === 'pdf' && source.pdfObjectUrl ? (
                <iframe
                  src={`${source.pdfObjectUrl}#toolbar=1`}
                  title={`PDF ampliado: ${source.fileName}`}
                  className="h-full w-full bg-slate-950"
                />
              ) : source.imageDataUrl ? (
                <img
                  src={source.imageDataUrl}
                  alt={`Dashboard ampliado: ${source.fileName}`}
                  className="max-h-full max-w-full object-contain"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
