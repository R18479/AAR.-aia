import type {
  DetectedUnitSummary,
  NumericColumnStat,
  ParsedTabularData,
} from '../types/analytics';

function detectDelimiter(sampleLines: string[]): string {
  const candidates = [';', '\t', ',', '|'];
  const scores = candidates.map((delim) => {
    const counts = sampleLines.map((line) => {
      let inQuotes = false;
      let count = 0;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === delim && !inQuotes) {
          count++;
        }
      }
      return count;
    });
    const nonZero = counts.filter((c) => c > 0);
    if (nonZero.length === 0) return { delim, score: 0 };
    const first = counts[0];
    const consistent = counts.filter((c) => c === first).length;
    return { delim, score: first * 2 + consistent * 3 };
  });

  scores.sort((a, b) => b.score - a.score);
  return scores[0].score > 0 ? scores[0].delim : ',';
}

function parseLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function parseLocalizedNumber(raw: string): {
  value: number | null;
  isCurrency: boolean;
  isPercentage: boolean;
} {
  const cleaned = raw.trim();
  if (!cleaned || cleaned === '-' || cleaned === 'N/A' || cleaned === '--') {
    return { value: null, isCurrency: false, isPercentage: false };
  }

  const isCurrency = /R\$|\$|BRL/i.test(cleaned);
  const isPercentage = cleaned.includes('%');

  let numericStr = cleaned
    .replace(/R\$/gi, '')
    .replace(/BRL/gi, '')
    .replace(/%/g, '')
    .replace(/\s+/g, '');

  const hasComma = numericStr.includes(',');
  const hasDot = numericStr.includes('.');

  if (hasComma && hasDot) {
    const lastComma = numericStr.lastIndexOf(',');
    const lastDot = numericStr.lastIndexOf('.');
    if (lastComma > lastDot) {
      numericStr = numericStr.replace(/\./g, '').replace(',', '.');
    } else {
      numericStr = numericStr.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = numericStr.split(',');
    if (parts.length === 2 && parts[1].length <= 2) {
      numericStr = numericStr.replace(',', '.');
    } else if (parts.length === 2 && parts[1].length === 3 && parts[0].length <= 3) {
      numericStr = numericStr.replace(',', '.');
    } else {
      numericStr = numericStr.replace(/,/g, '');
    }
  }

  if (!/^[+-]?\d+(\.\d+)?$/.test(numericStr)) {
    return { value: null, isCurrency, isPercentage };
  }

  const parsed = Number(numericStr);
  if (!Number.isFinite(parsed)) {
    return { value: null, isCurrency, isPercentage };
  }

  return { value: parsed, isCurrency, isPercentage };
}

export function formatStatNumber(
  num: number,
  options: { isCurrency?: boolean; isPercentage?: boolean } = {}
): string {
  if (options.isCurrency) {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 2,
    }).format(num);
  }
  if (options.isPercentage) {
    return `${new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }).format(num)}%`;
  }
  return new Intl.NumberFormat('pt-BR', {
    maximumFractionDigits: 2,
  }).format(num);
}

function findColumnIndex(headers: string[], patterns: RegExp[]): number {
  for (const pattern of patterns) {
    const idx = headers.findIndex((h) => pattern.test(h.trim()));
    if (idx >= 0) return idx;
  }
  return -1;
}

export function isNonStoreAggregateLabel(raw: string): boolean {
  const normalized = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized || normalized === 'n a' || normalized === 'na' || normalized === 'null') {
    return true;
  }

  return /^(total|total geral|sub ?total|geral|consolidado|consolidado.*rede|rede|toda a rede|todas as lojas|todas as unidades|media|media da rede|media geral|resumo|soma|meta|metas|objetivo|benchmark|orcamento|nao informado|sem unidade|indefinido|outros)$/.test(
    normalized
  );
}

function extractAllUnitsFromRows(
  headers: string[],
  rows: string[][]
): { unitColIdx: number; detectedUnits: DetectedUnitSummary[] } {
  const unitColIdx = findColumnIndex(headers, [
    /^(unidade|loja|filial|nome_loja|nome_unidade|nome_filial|estabelecimento|store|branch)$/i,
    /(unidade|loja|filial|store|estabelecimento)/i,
  ]);

  if (unitColIdx < 0) {
    return { unitColIdx: -1, detectedUnits: [] };
  }

  const codeColIdx = findColumnIndex(headers, [
    /^(cod|codigo|código|cod_loja|cod_filial|cod_unidade|id_loja|num_loja)$/i,
  ]);
  const regionColIdx = findColumnIndex(headers, [
    /(regiao|região|formato|regional|bandeira|cidade|uf)/i,
  ]);
  const salesColIdx = findColumnIndex(headers, [
    /(venda_rs|venda_total|venda_dia|faturamento|receita|^venda)/i,
  ]);
  const lossRsColIdx = findColumnIndex(headers, [
    /(perda_rs|quebra_rs|quebra_conhecida_rs|perda_total|valor_perda|prejuizo|^perda$)/i,
  ]);
  const lossPctColIdx = findColumnIndex(headers, [
    /(quebra_%|quebra_total_%|perda_%|perc_perda|taxa_perda|%_perda|%_quebra)/i,
  ]);
  const ruptureColIdx = findColumnIndex(headers, [/(ruptura)/i]);
  const marginColIdx = findColumnIndex(headers, [/(margem)/i]);

  const grouped = new Map<string, string[][]>();
  for (const row of rows) {
    const rawName = (row[unitColIdx] ?? '').trim();
    if (!rawName || isNonStoreAggregateLabel(rawName)) {
      continue;
    }
    const existing = grouped.get(rawName);
    if (existing) {
      existing.push(row);
    } else {
      grouped.set(rawName, [row]);
    }
  }

  const detectedUnits: DetectedUnitSummary[] = [];

  for (const [nome, unitRows] of grouped.entries()) {
    const codigo =
      codeColIdx >= 0 && unitRows[0][codeColIdx]
        ? unitRows[0][codeColIdx].trim()
        : '—';
    const formatoOuRegiao =
      regionColIdx >= 0 && unitRows[0][regionColIdx]
        ? unitRows[0][regionColIdx].trim()
        : 'Não informado';

    const sumCol = (idx: number) => {
      if (idx < 0) return null;
      let total = 0;
      let count = 0;
      for (const r of unitRows) {
        const parsed = parseLocalizedNumber(r[idx] ?? '');
        if (parsed.value !== null) {
          total += parsed.value;
          count++;
        }
      }
      return count > 0 ? total : null;
    };

    const avgCol = (idx: number) => {
      if (idx < 0) return null;
      let total = 0;
      let count = 0;
      for (const r of unitRows) {
        const parsed = parseLocalizedNumber(r[idx] ?? '');
        if (parsed.value !== null) {
          total += parsed.value;
          count++;
        }
      }
      return count > 0 ? total / count : null;
    };

    const vendaNum = sumCol(salesColIdx);
    const perdaNum = sumCol(lossRsColIdx);
    const avgLossPct = avgCol(lossPctColIdx);
    const computedLossPct =
      vendaNum && vendaNum > 0 && perdaNum !== null
        ? (perdaNum / vendaNum) * 100
        : avgLossPct;
    const avgRuptura = avgCol(ruptureColIdx);
    const avgMargem = avgCol(marginColIdx);

    const vendaTotal =
      vendaNum !== null ? formatStatNumber(vendaNum, { isCurrency: true }) : undefined;
    const perdaTotal =
      perdaNum !== null ? formatStatNumber(perdaNum, { isCurrency: true }) : undefined;
    const percentualPerda =
      computedLossPct !== null
        ? formatStatNumber(computedLossPct, { isPercentage: true })
        : undefined;
    const ruptura =
      avgRuptura !== null
        ? formatStatNumber(avgRuptura, { isPercentage: true })
        : undefined;
    const margem =
      avgMargem !== null
        ? formatStatNumber(avgMargem, { isPercentage: true })
        : undefined;

    const parts = [
      `${nome} (Cód: ${codigo}, Região/Formato: ${formatoOuRegiao}, ${unitRows.length} registros)`,
      vendaTotal ? `Venda=${vendaTotal}` : null,
      perdaTotal ? `Perda=${perdaTotal}` : null,
      percentualPerda ? `%Perda=${percentualPerda}` : null,
      ruptura ? `Ruptura=${ruptura}` : null,
      margem ? `Margem=${margem}` : null,
    ].filter(Boolean);

    detectedUnits.push({
      nome,
      codigo,
      formatoOuRegiao,
      rowCount: unitRows.length,
      vendaTotal,
      perdaTotal,
      percentualPerda,
      ruptura,
      margem,
      summaryLine: `- ${parts.join(' | ')}`,
    });
  }

  return { unitColIdx, detectedUnits };
}

function buildStratifiedSample(
  rows: string[][],
  unitColIdx: number,
  maxRows = 120
): string[][] {
  if (rows.length <= maxRows || unitColIdx < 0) {
    return rows.slice(0, maxRows);
  }

  // Group rows by unit so EVERY unit gets represented in the sample sent to AI
  const buckets = new Map<string, string[][]>();
  for (const row of rows) {
    const key = (row[unitColIdx] ?? 'Sem_Unidade').trim();
    const list = buckets.get(key);
    if (list) list.push(row);
    else buckets.set(key, [row]);
  }

  const unitCount = Math.max(1, buckets.size);
  const perUnitQuota = Math.max(2, Math.floor(maxRows / unitCount));
  const sampled: string[][] = [];

  for (const unitRows of buckets.values()) {
    sampled.push(...unitRows.slice(0, perUnitQuota));
    if (sampled.length >= maxRows) break;
  }

  return sampled.slice(0, maxRows);
}

export function parseTabularText(rawText: string): ParsedTabularData {
  const normalized = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');
  const rawLines = normalized
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  if (rawLines.length < 2) {
    throw new Error(
      'O arquivo precisa conter ao menos uma linha de cabeçalho e uma linha de dados.'
    );
  }

  const delimiter = detectDelimiter(rawLines.slice(0, 10));
  const parsedMatrix = rawLines.map((line) => parseLine(line, delimiter));
  const headers = parsedMatrix[0].map((h, idx) => h || `Coluna_${idx + 1}`);
  const colCount = headers.length;

  const rows = parsedMatrix.slice(1).map((row) => {
    if (row.length === colCount) return row;
    if (row.length < colCount) {
      return [...row, ...Array(colCount - row.length).fill('')];
    }
    return row.slice(0, colCount);
  });

  const numericStats: NumericColumnStat[] = [];

  for (let colIdx = 0; colIdx < colCount; colIdx++) {
    const colName = headers[colIdx];
    if (/^(id|cod|código|codigo|sku|ean|gtin|nf|nota|loja|filial|unidade)$/i.test(colName.trim())) {
      continue;
    }

    const nums: number[] = [];
    let currencyVotes = 0;
    let percentVotes = 0;

    for (const row of rows) {
      const res = parseLocalizedNumber(row[colIdx] ?? '');
      if (res.value !== null) {
        nums.push(res.value);
        if (res.isCurrency) currencyVotes++;
        if (res.isPercentage) percentVotes++;
      }
    }

    if (nums.length >= Math.max(1, Math.floor(rows.length * 0.5))) {
      const sum = nums.reduce((acc, v) => acc + v, 0);
      const avg = sum / nums.length;
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      const isCurrency =
        currencyVotes > 0 ||
        /r\$|venda|faturamento|receita|valor|custo|perda_rs|prejuizo/i.test(colName);
      const isPercentage =
        percentVotes > 0 || /%|perc|taxa|margem|quebra|ruptura|ating/i.test(colName);

      numericStats.push({
        column: colName,
        count: nums.length,
        sum,
        avg,
        min,
        max,
        isCurrency,
        isPercentage,
      });
    }
  }

  const { unitColIdx, detectedUnits } = extractAllUnitsFromRows(headers, rows);

  const summarySections: string[] = [];

  if (numericStats.length > 0) {
    summarySections.push(
      numericStats
        .map((stat) => {
          const fmt = (v: number) =>
            formatStatNumber(v, {
              isCurrency: stat.isCurrency,
              isPercentage: stat.isPercentage,
            });
          return `- ${stat.column}: soma=${fmt(stat.sum)} | média=${fmt(stat.avg)} | mín=${fmt(stat.min)} | máx=${fmt(stat.max)} (${stat.count} registros)`;
        })
        .join('\n')
    );
  }

  if (detectedUnits.length > 0) {
    summarySections.push(
      `\nTODAS AS UNIDADES DETECTADAS NA PLANILHA (${detectedUnits.length} unidades no total — OBRIGATÓRIO mapear TODAS sem omitir nenhuma):\n` +
        detectedUnits.map((u) => u.summaryLine).join('\n')
    );
  }

  const summaryText =
    summarySections.length > 0
      ? summarySections.join('\n')
      : 'Nenhuma coluna estritamente numérica agregada automaticamente.';

  const sampledRows = buildStratifiedSample(rows, unitColIdx, 120);
  const sampleCsvText = [
    headers.join(' | '),
    ...sampledRows.map((r) => r.join(' | ')),
    rows.length > sampledRows.length
      ? `... (+${rows.length - sampledRows.length} linhas adicionais omitidas na amostra estratificada; o resumo acima cobre 100% das ${rows.length} linhas e todas as ${detectedUnits.length} unidades)`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  return {
    headers,
    rows,
    totalRows: rows.length,
    totalColumns: colCount,
    delimiter,
    numericStats,
    detectedUnits,
    unitColumnName: unitColIdx >= 0 ? headers[unitColIdx] : null,
    summaryText,
    sampleCsvText,
  };
}
