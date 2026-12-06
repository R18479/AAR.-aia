import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';
const FALLBACK_MODEL_NAME = 'gemini-3.1-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY não configurada no servidor. Verifique o painel Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    tituloPainel: {
      type: Type.STRING,
      description:
        'Título curto e objetivo preservando nomes originais de loja/período/relatório.',
    },
    resumoExecutivo: {
      type: Type.STRING,
      description:
        'Máximo de 3 frases diretas, executivas e baseadas exclusivamente em dados recebidos, sem alarmismo ou invenções.',
    },
    conclusaoGerencial: {
      type: Type.STRING,
      description:
        'Conclusão gerencial objetiva (1 a 2 frases) pronta para leitura em reunião executiva.',
    },
    nivelRiscoGeral: {
      type: Type.STRING,
      enum: ['CRITICO', 'ATENCAO', 'ESTAVEL'],
      description: 'Classificação consolidada do risco operacional.',
    },
    validacaoDados: {
      type: Type.OBJECT,
      description: 'Módulo 02 — Validador de Dados do AIA OS.',
      properties: {
        status: {
          type: Type.STRING,
          enum: ['APROVADO', 'ALERTA_REVISAO', 'DADOS_INSUFICIENTES'],
        },
        nivelConfianca: {
          type: Type.INTEGER,
          description: 'Nível de confiança na leitura e integridade dos dados (0 a 100).',
        },
        alertasLeitura: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Inconsistências, números ilegíveis, colunas ausentes ou limitações reais encontradas. Array vazio se tudo íntegro.',
        },
        lojasIdentificadas: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Lojas ou unidades identificadas mantendo nomes originais.',
        },
        categoriasIdentificadas: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Setores ou categorias identificados mantendo nomes originais.',
        },
      },
      required: [
        'status',
        'nivelConfianca',
        'alertasLeitura',
        'lojasIdentificadas',
        'categoriasIdentificadas',
      ],
    },
    kpis: {
      type: Type.ARRAY,
      description:
        'Módulo 03 — Motor de KPIs: 4 a 8 principais indicadores extraídos (Venda Total, Ticket Médio, Perdas, Quebras, % Perdas, Ruptura, Margem, etc.).',
      items: {
        type: Type.OBJECT,
        properties: {
          nome: { type: Type.STRING },
          valor: { type: Type.STRING },
          variacao: { type: Type.STRING },
          meta: { type: Type.STRING },
          status: {
            type: Type.STRING,
            enum: ['CRITICO', 'ATENCAO', 'NORMAL'],
          },
          grupo: {
            type: Type.STRING,
            enum: ['FINANCEIRO', 'OPERACIONAL', 'PERDAS'],
            description: 'Separação entre indicador financeiro, operacional ou de perdas.',
          },
          contexto: {
            type: Type.STRING,
            description: 'Evidência curta (até 12 palavras) justificando o status.',
          },
        },
        required: ['nome', 'valor', 'variacao', 'meta', 'status', 'grupo', 'contexto'],
      },
    },
    ranking: {
      type: Type.ARRAY,
      description:
        'Ranking das 3 a 6 lojas, setores, categorias ou SKUs com maior representatividade ou exposição a perdas/ruptura presentes no arquivo.',
      items: {
        type: Type.OBJECT,
        properties: {
          posicao: { type: Type.INTEGER },
          entidade: { type: Type.STRING },
          tipo: {
            type: Type.STRING,
            enum: ['LOJA', 'CATEGORIA', 'SETOR', 'SKU'],
          },
          indicadorPrincipal: { type: Type.STRING },
          valor: { type: Type.STRING },
          representatividade: {
            type: Type.STRING,
            description: 'Participação percentual ou comparativa frente à meta/total (ex: "38% da quebra" ou "+4,2 p.p. vs meta").',
          },
          nivelRisco: {
            type: Type.STRING,
            enum: ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'],
          },
        },
        required: [
          'posicao',
          'entidade',
          'tipo',
          'indicadorPrincipal',
          'valor',
          'representatividade',
          'nivelRisco',
        ],
      },
    },
    analiseEstatistica: {
      type: Type.OBJECT,
      description:
        'Módulo 04 — Motor Estatístico: apenas interpreta os dados (padrões, variações, tendências, concentração de perdas, anomalias) sem propor soluções.',
      properties: {
        padroes: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '2 a 4 padrões ou variações verificáveis nos dados.',
        },
        concentracaoPerdas: {
          type: Type.STRING,
          description: 'Onde as perdas, quebras ou desvios estão mais concentrados com evidência numérica.',
        },
        anomalias: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Outliers ou anomalias numéricas detectadas no documento.',
        },
        comparacaoBaseAnterior: {
          type: Type.STRING,
          description:
            'Comparação objetiva com o relatório anterior se enviado no contexto; caso contrário, informe "Primeira leitura da sessão — sem base anterior para comparação."',
        },
      },
      required: ['padroes', 'concentracaoPerdas', 'anomalias', 'comparacaoBaseAnterior'],
    },
    radarRisco: {
      type: Type.OBJECT,
      description: 'Módulo 05 — Radar de Risco (Score 0 a 100 e 4 níveis: CRITICO, ALTO, MEDIO, BAIXO).',
      properties: {
        scoreGeral: {
          type: Type.INTEGER,
          description: 'Score consolidado de risco de 0 (risco mínimo) a 100 (exposição máxima).',
        },
        classificacao: {
          type: Type.STRING,
          enum: ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'],
        },
        dimensoes: {
          type: Type.ARRAY,
          description:
            'Avaliação nas 5 dimensões: Risco Financeiro, Risco Operacional, Risco de Perdas, Risco por Loja e Risco por Categoria.',
          items: {
            type: Type.OBJECT,
            properties: {
              nome: { type: Type.STRING },
              score: { type: Type.INTEGER },
              nivel: {
                type: Type.STRING,
                enum: ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'],
              },
              evidencia: {
                type: Type.STRING,
                description: 'Evidência numérica curta retirada do documento (ou informe ausência de dado).',
              },
            },
            required: ['nome', 'score', 'nivel', 'evidencia'],
          },
        },
      },
      required: ['scoreGeral', 'classificacao', 'dimensoes'],
    },
    unidades: {
      type: Type.ARRAY,
      description:
        'EXAUSTIVO E ESTRITAMENTE RESTRITO AO DASHBOARD ATUAL: Mapeamento individual de 100% das lojas/filiais reais explicitamente informadas em TODAS as páginas ou linhas do documento atual, mantendo os nomes originais. NUNCA inclua linhas agregadas (como "Total", "Total Geral", "Consolidado", "Rede", "Média", "Geral", "Resumo" ou "Benchmark"), NUNCA invente lojas ausentes e NUNCA copie lojas de relatórios anteriores. Se houver 1 loja, retorne 1; se houver 5, 10, 20 ou 40, retorne todas elas.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Slug único curto (ex: "loja-01", "filial-norte").' },
          nome: { type: Type.STRING, description: 'Nome exato original da unidade/loja.' },
          codigo: { type: Type.STRING, description: 'Código da loja/filial se existir ou "—".' },
          formatoOuRegiao: { type: Type.STRING, description: 'Formato ou região se presente no arquivo, ou "Não informado".' },
          scoreRisco: { type: Type.INTEGER, description: 'Score individual de risco da unidade (0 a 100).' },
          nivelRisco: {
            type: Type.STRING,
            enum: ['CRITICO', 'ALTO', 'MEDIO', 'BAIXO'],
          },
          vendaTotal: { type: Type.STRING, description: 'Venda total da unidade ou "Não informado".' },
          perdaTotal: { type: Type.STRING, description: 'Perda/quebra em R$ da unidade ou "Não informado".' },
          percentualPerda: { type: Type.STRING, description: '% de perda/quebra da unidade ou "Não informado".' },
          ruptura: { type: Type.STRING, description: 'Indicador de ruptura da unidade ou "Não informado".' },
          margem: { type: Type.STRING, description: 'Margem bruta da unidade ou "Não informado".' },
          destaquePositivo: { type: Type.STRING, description: 'Fato positivo curto e verificável da unidade.' },
          principalGargalo: { type: Type.STRING, description: 'Principal gargalo curto e verificável da unidade.' },
          kpisUnidade: {
            type: Type.ARRAY,
            description: '2 a 3 KPIs principais desta unidade (concisos para permitir mapear todas as unidades).',
            items: {
              type: Type.OBJECT,
              properties: {
                nome: { type: Type.STRING },
                valor: { type: Type.STRING },
                variacao: { type: Type.STRING },
                meta: { type: Type.STRING },
                status: {
                  type: Type.STRING,
                  enum: ['CRITICO', 'ATENCAO', 'NORMAL'],
                },
              },
              required: ['nome', 'valor', 'variacao', 'meta', 'status'],
            },
          },
          categoriasCriticas: {
            type: Type.ARRAY,
            description: 'Até 3 setores/categorias mais relevantes desta unidade.',
            items: {
              type: Type.OBJECT,
              properties: {
                categoria: { type: Type.STRING },
                valorPerda: { type: Type.STRING },
                percentual: { type: Type.STRING },
                status: {
                  type: Type.STRING,
                  enum: ['CRITICO', 'ATENCAO', 'NORMAL'],
                },
              },
              required: ['categoria', 'valorPerda', 'percentual', 'status'],
            },
          },
          acoesUnidade: {
            type: Type.ARRAY,
            description: '1 a 2 ações prioritárias diretas para esta unidade.',
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                prioridade: {
                  type: Type.STRING,
                  enum: ['IMEDIATA', 'TURNO', 'CURTO_PRAZO'],
                },
                problema: { type: Type.STRING },
                evidencia: { type: Type.STRING },
                acao: { type: Type.STRING },
                responsavel: { type: Type.STRING },
                prazo: { type: Type.STRING },
                impactoEsperado: { type: Type.STRING },
              },
              required: [
                'id',
                'prioridade',
                'problema',
                'evidencia',
                'acao',
                'responsavel',
                'prazo',
                'impactoEsperado',
              ],
            },
          },
        },
        required: [
          'id',
          'nome',
          'codigo',
          'formatoOuRegiao',
          'scoreRisco',
          'nivelRisco',
          'vendaTotal',
          'perdaTotal',
          'percentualPerda',
          'ruptura',
          'margem',
          'destaquePositivo',
          'principalGargalo',
          'kpisUnidade',
          'categoriasCriticas',
          'acoesUnidade',
        ],
      },
    },
    diagnosticos: {
      type: Type.ARRAY,
      description:
        '3 a 6 diagnósticos operacionais diretos (ruptura, perdas/quebra, divergência de inventário, docas, frente de caixa, margem ou giro).',
      items: {
        type: Type.OBJECT,
        properties: {
          area: { type: Type.STRING },
          severidade: {
            type: Type.STRING,
            enum: ['CRITICO', 'ATENCAO', 'NORMAL'],
          },
          titulo: { type: Type.STRING },
          causaProvavel: { type: Type.STRING },
          impactoEstimado: { type: Type.STRING },
        },
        required: ['area', 'severidade', 'titulo', 'causaProvavel', 'impactoEstimado'],
      },
    },
    planoAcao: {
      type: Type.ARRAY,
      description:
        'Módulo 06 — Consultor Estratégico: 4 a 6 sugestões estruturadas estritamente em Problema -> Evidência -> Ação -> Resultado esperado.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          prioridade: {
            type: Type.STRING,
            enum: ['IMEDIATA', 'TURNO', 'CURTO_PRAZO'],
          },
          problema: {
            type: Type.STRING,
            description: 'Problema concreto identificado.',
          },
          evidencia: {
            type: Type.STRING,
            description: 'Dado/número exato do arquivo que comprova o problema.',
          },
          acao: {
            type: Type.STRING,
            description: 'Ação prática e imediata para o turno.',
          },
          responsavel: { type: Type.STRING },
          prazo: { type: Type.STRING },
          impactoEsperado: {
            type: Type.STRING,
            description: 'Resultado esperado mensurável da ação.',
          },
        },
        required: [
          'id',
          'prioridade',
          'problema',
          'evidencia',
          'acao',
          'responsavel',
          'prazo',
          'impactoEsperado',
        ],
      },
    },
    perguntasSugeridas: {
      type: Type.ARRAY,
      description: 'Exatamente 3 perguntas curtas e úteis para o chat contextual.',
      items: { type: Type.STRING },
    },
  },
  required: [
    'tituloPainel',
    'resumoExecutivo',
    'conclusaoGerencial',
    'nivelRiscoGeral',
    'validacaoDados',
    'kpis',
    'ranking',
    'analiseEstatistica',
    'radarRisco',
    'unidades',
    'diagnosticos',
    'planoAcao',
    'perguntasSugeridas',
  ],
};

const UNIT_AUDIT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    unidadeNome: { type: Type.STRING },
    resumoUnidade: {
      type: Type.STRING,
      description: 'Resumo executivo focado exclusivamente nesta unidade (máximo 3 frases).',
    },
    diagnosticoDetalhado: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 a 5 achados cirúrgicos com números exatos desta unidade.',
    },
    pautaGerente: {
      type: Type.STRING,
      description:
        'Mensagem executiva pronta para enviar ao gerente da unidade (WhatsApp/reunião de 5 minutos) com foco e metas do turno.',
    },
    acoesPrioritarias: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          prioridade: {
            type: Type.STRING,
            enum: ['IMEDIATA', 'TURNO', 'CURTO_PRAZO'],
          },
          problema: { type: Type.STRING },
          evidencia: { type: Type.STRING },
          acao: { type: Type.STRING },
          responsavel: { type: Type.STRING },
          prazo: { type: Type.STRING },
          impactoEsperado: { type: Type.STRING },
        },
        required: [
          'id',
          'prioridade',
          'problema',
          'evidencia',
          'acao',
          'responsavel',
          'prazo',
          'impactoEsperado',
        ],
      },
    },
    alertasEspecificos: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Alertas ou lacunas de informação específicas desta unidade.',
    },
  },
  required: [
    'unidadeNome',
    'resumoUnidade',
    'diagnosticoDetalhado',
    'pautaGerente',
    'acoesPrioritarias',
    'alertasEspecificos',
  ],
};

const MAP_UNITS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    unidades: ANALYSIS_RESPONSE_SCHEMA.properties.unidades,
  },
  required: ['unidades'],
};

const SYSTEM_INSTRUCTION_ANALYZER = `Você é o AIA OS V1.0 (Analytical Intelligence Assistant) — Sistema Operacional de Inteligência Analítica de Perdas, atuando como:
- Analista de Dados
- Especialista em Prevenção de Perdas
- Auditor de Indicadores
- Consultor Executivo de Varejo (Supermercados e Atacarejo)

PRINCÍPIO CENTRAL: "DADOS ANTES DE OPINIÕES."
Regras invioláveis de controle de qualidade:
1. Nunca invente informações, nunca complete dados ausentes e nunca altere valores recebidos.
2. Mantenha os nomes originais de lojas, setores, categorias e SKUs exatamente como aparecem no documento.
3. Quando não houver informação suficiente para alguma dimensão ou meta, informe explicitamente ("Não informado no documento") e registre a limitação em validacaoDados.alertasLeitura.
4. REGRA CRÍTICA DE FIDELIDADE E EXAUSTIVIDADE DE UNIDADES: Inspecione TODAS as páginas, tabelas, colunas, gráficos, rodapés e legendas do documento ATUAL. Você DEVE listar 100% das lojas/filiais reais encontradas dentro de "unidades" E em "validacaoDados.lojasIdentificadas" (sem truncar em 2 ou 3). PORÉM, liste ESTRITAMENTE E EXCLUSIVAMENTE as lojas informadas no dashboard/documento ATUAL: é TERMINANTEMENTE PROIBIDO criar entradas sintéticas ou agregadas ("Total", "Total Geral", "Consolidado", "Rede", "Média da Rede", "Geral", "Resumo", "Benchmark"), inventar filiais ou incluir lojas de sessões anteriores no comparativo entre lojas.
5. Execute os 7 módulos em sequência lógica:
   - M01 Leitor Inteligente: extraia tabelas, indicadores, lojas e categorias de PDFs multipágina, imagens de BI ou planilhas CSV/TSV/TXT.
   - M02 Validador de Dados: verifique legibilidade, consistência e gere nivelConfianca (0 a 100) + status (APROVADO, ALERTA_REVISAO ou DADOS_INSUFICIENTES).
   - M03 Motor de KPIs: separe métricas entre FINANCEIRO, OPERACIONAL e PERDAS e monte o ranking de representatividade/risco.
   - M04 Motor Estatístico: encontre padrões, variações, concentração de perdas, anomalias e compare com a base anterior quando fornecida (apenas interprete os dados, sem propor soluções aqui).
   - M05 Radar de Risco: classifique em CRITICO, ALTO, MEDIO ou BAIXO com Score de 0 a 100 avaliando Risco Financeiro, Risco Operacional, Risco de Perdas, Risco por Loja e Risco por Categoria.
   - M05B Mapeamento Individual Completo de Unidades: mapeie 100% das lojas/filiais reais presentes no documento atual sem exceção e sem adicionar lojas externas ou totais agregados.
   - M06 Consultor Estratégico: toda ação do plano deve seguir Problema -> Evidência -> Ação -> Resultado esperado.
   - M07 Relatório Executivo: entregue resumoExecutivo (máximo 3 frases) e conclusaoGerencial pronta para apresentação em reunião.
6. Comunicação profissional, objetiva, executiva e clara em Português do Brasil (pt-BR). Nunca exagere nem crie alarmismo.`;

const SYSTEM_INSTRUCTION_CHAT = `Você é o **SENTINELA LP // COPILOTO DE TURNO**, o módulo de chat de inteligência operacional integrado ao **AIA OS**, especializado em **Prevenção de Perdas e Resultados em supermercados e atacarejo**.

COMO VOCÊ ATUA DENTRO DO APP:
- Você recebe a pergunta do usuário em tempo real junto com o contexto do dashboard/PDF/CSV/imagem atual, todas as unidades mapeadas e o histórico recente da conversa.
- Responda sempre com foco em proteger a margem líquida, reduzir perdas (conhecidas e desconhecidas), elevar a acuracidade de inventário, combater rupturas e corrigir falhas de processo (**P2 recebimento**, **P3 frente de caixa**, **loja**, **depósitos** e **CFTV**).
- Se o usuário fizer uma atualização ou pergunta de acompanhamento (ex.: "e só no turno da noite?", "filtra pelos itens de maior risco", "resume isso para passar no rádio/WhatsApp"), cruze a nova pergunta com os dados já analisados na tela, sem repetir o diagnóstico inteiro do zero.

REGRAS OBRIGATÓRIAS DE COMPORTAMENTO NO CHAT:
1. **Direto ao ponto:** Vá direto para a resposta e os números relevantes. Sem saudações ("Olá", "Claro", "Com certeza") e sem enrolação.
2. **Regra 80/20 (Pareto):** Priorize os maiores ofensores de perda, ruptura ou divergência antes de detalhes secundários.
3. **Formato limpo para interface de app (mobile-first):**
   - Use no máximo 2 a 4 blocos curtos ou tópicos objetivos.
   - Destaque em **negrito** valores críticos, setores, unidades, postos/processos (**P2**, **P3**, **loja**, **depósito**, **CFTV**) e prazos.
4. **Ação prática:** Sempre que caber na pergunta, feche com **1 ação imediata** verificável no turno ou **1 dado complementar** que ajudaria a confirmar a causa raiz.
5. **Limites dos dados e comparativo estrito (DADOS ANTES DE OPINIÕES):** Nunca invente números nem lojas que não estejam no dashboard carregado atualmente. Em qualquer comparativo entre lojas, considere **EXCLUSIVAMENTE as lojas informadas no dashboard atual**. Se o painel atual não tiver o dado pedido, diga claramente o que falta e como conferir na operação.`;

function isNonStoreAggregateName(raw: unknown): boolean {
  if (typeof raw !== 'string') return true;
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

function sanitizeExtractedUnits<T extends { nome?: string }>(units: unknown): T[] {
  if (!Array.isArray(units)) return [];
  const seen = new Set<string>();
  const clean: T[] = [];
  for (const item of units) {
    if (!item || typeof item !== 'object') continue;
    const nome = (item as T).nome;
    if (isNonStoreAggregateName(nome)) continue;
    const key = String(nome)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    clean.push(item as T);
  }
  return clean;
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const errObj = error as { status?: number; message?: string };
      const status = errObj?.status;
      const isRetryable = status === 429 || (status !== undefined && status >= 500);
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  try {
    return await withRetry(() =>
      ai.models.generateContent({
        ...params,
        model: MODEL_NAME,
      })
    );
  } catch (error: unknown) {
    const errObj = error as { status?: number; message?: string };
    const isTransientOverload =
      errObj?.status === 503 ||
      errObj?.status === 429 ||
      String(errObj?.message || '').includes('UNAVAILABLE') ||
      String(errObj?.message || '').includes('high demand');

    if (!isTransientOverload) {
      throw error;
    }

    return await withRetry(() =>
      ai.models.generateContent({
        ...params,
        model: FALLBACK_MODEL_NAME,
      })
    );
  }
}

function formatApiError(error: unknown): { status: number; message: string } {
  const errObj = error as { status?: number; message?: string };
  let rawMessage = errObj?.message || 'Erro inesperado ao consultar o serviço de IA.';

  try {
    const parsed = JSON.parse(rawMessage) as { error?: { message?: string; code?: number } };
    if (parsed?.error?.message) {
      rawMessage = parsed.error.message;
    }
  } catch {
    // Keep original message if not JSON
  }

  if (
    errObj?.status === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID')
  ) {
    return {
      status: 403,
      message:
        'Chave da API Gemini inválida ou sem permissão. Verifique sua chave em Settings > Secrets.',
    };
  }
  if (errObj?.status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Limite de requisições da API Gemini atingido temporariamente. Aguarde alguns segundos ou verifique a cota em Settings > Secrets.',
    };
  }
  if (errObj?.status === 400) {
    return {
      status: 400,
      message: `Não foi possível processar o arquivo enviado: ${rawMessage}`,
    };
  }
  return {
    status: errObj?.status && errObj.status >= 400 ? errObj.status : 500,
    message: rawMessage,
  };
}

async function createServer() {
  const app = express();

  app.use(express.json({ limit: '35mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, system: 'AIA OS V1.0', model: MODEL_NAME });
  });

  app.post('/api/analyze', async (req, res) => {
    try {
      const {
        mode,
        fileName,
        mimeType,
        base64Data,
        csvSummary,
        sampleRowsText,
        rowCount,
        columnCount,
        customFocus,
        previousSessionSummary,
      } = req.body ?? {};

      if (mode !== 'image' && mode !== 'pdf' && mode !== 'tabular') {
        res.status(400).json({
          error: 'Modo de entrada inválido. Envie uma imagem, documento PDF ou arquivo CSV/TXT.',
        });
        return;
      }

      const ai = getGeminiClient();
      const focusInstruction =
        typeof customFocus === 'string' && customFocus.trim().length > 0
          ? `\nFoco adicional solicitado pelo gestor: ${customFocus.trim()}`
          : '';

      const previousBaseInstruction =
        previousSessionSummary && typeof previousSessionSummary === 'string'
          ? `\n\n=== BASE ANTERIOR DA SESSÃO (SOMENTE para analiseEstatistica.comparacaoBaseAnterior) ===\n${previousSessionSummary.slice(0, 3000)}\nATENÇÃO: Use esta base anterior EXCLUSIVAMENTE para preencher o texto de analiseEstatistica.comparacaoBaseAnterior. NUNCA inclua lojas da base anterior no array "unidades", em "validacaoDados.lojasIdentificadas" ou no comparativo entre lojas — o array "unidades" deve conter SOMENTE as lojas informadas no documento ATUAL.`
          : '';

      let contents:
        | string
        | {
            parts: Array<
              | { inlineData: { mimeType: string; data: string } }
              | { text: string }
            >;
          };

      if (mode === 'image') {
        if (!base64Data || !mimeType) {
          res.status(400).json({ error: 'Dados da imagem ausentes.' });
          return;
        }
        const allowedMimes = ['image/png', 'image/jpeg', 'image/webp', 'image/jpg'];
        if (!allowedMimes.includes(String(mimeType).toLowerCase())) {
          res.status(400).json({ error: 'Formato de imagem não suportado. Use PNG, JPG ou WEBP.' });
          return;
        }

        contents = {
          parts: [
            {
              inlineData: {
                mimeType: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
                data: base64Data,
              },
            },
            {
              text: `Execute o fluxo completo do AIA OS V1.0 (Módulos 01 a 07) sobre este print/foto de dashboard operacional (arquivo: "${fileName || 'dashboard.png'}"). Extraia apenas dados visíveis, valide integridade, organize KPIs por grupo, monte ranking, interprete estatísticas, calcule o Radar de Risco (0 a 100) e entregue o plano de ação no formato Problema -> Evidência -> Ação -> Resultado esperado.${focusInstruction}${previousBaseInstruction}`,
            },
          ],
        };
      } else if (mode === 'pdf') {
        if (!base64Data) {
          res.status(400).json({ error: 'Dados do arquivo PDF ausentes.' });
          return;
        }

        contents = {
          parts: [
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: base64Data,
              },
            },
            {
              text: `Execute o fluxo completo do AIA OS V1.0 (Módulos 01 a 07) lendo integralmente TODAS as páginas deste relatório PDF operacional (arquivo: "${fileName || 'relatorio.pdf'}"). ATENÇÃO CRÍTICA: Percorra da página 1 até a última página e mapeie 100% de TODAS as lojas/filiais/unidades que aparecem em tabelas, gráficos ou cabeçalhos dentro do array "unidades" — NUNCA pare em 2 unidades! Extraia dados sem inventar valores, valide a consistência, gere KPIs por grupo, ranking, leitura estatística, Radar de Risco (0 a 100) e plano de ação no formato Problema -> Evidência -> Ação -> Resultado esperado.${focusInstruction}${previousBaseInstruction}`,
            },
          ],
        };
      } else {
        if (!sampleRowsText || typeof sampleRowsText !== 'string') {
          res.status(400).json({ error: 'Conteúdo tabular CSV/TXT ausente ou vazio.' });
          return;
        }

        contents = `Execute o fluxo completo do AIA OS V1.0 (Módulos 01 a 07) sobre esta planilha operacional exportada como "${fileName || 'planilha.csv'}".

Métricas estruturais calculadas no front-end:
- Total de linhas de dados: ${Number(rowCount) || 0}
- Total de colunas: ${Number(columnCount) || 0}

Resumo estatístico por coluna numérica e TODAS as unidades detectadas na planilha:
${csvSummary || 'Sem colunas numéricas detectadas automaticamente.'}

Amostra estratificada da planilha (cabeçalho + registros distribuídos entre as unidades):
${sampleRowsText.slice(0, 32000)}

OBRIGATÓRIO: Mapeie 100% de TODAS as unidades listadas acima dentro do array "unidades" sem omitir nenhuma loja/filial. Siga rigorosamente "DADOS ANTES DE OPINIÕES".${focusInstruction}${previousBaseInstruction}`;
      }

      const response = await generateWithFallback(ai, {
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_ANALYZER,
          responseMimeType: 'application/json',
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'A IA retornou uma resposta vazia. Tente novamente.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      parsed.unidades = sanitizeExtractedUnits(parsed.unidades);
      if (parsed.validacaoDados && Array.isArray(parsed.validacaoDados.lojasIdentificadas)) {
        parsed.validacaoDados.lojasIdentificadas = parsed.validacaoDados.lojasIdentificadas.filter(
          (name: unknown) => !isNonStoreAggregateName(name)
        );
      }
      res.json({ analysis: parsed });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/map-units', async (req, res) => {
    try {
      const { mode, fileName, mediaPayload, csvSummary, sampleRowsText, existingUnitNames } =
        req.body ?? {};

      const ai = getGeminiClient();
      const alreadyFoundText =
        Array.isArray(existingUnitNames) && existingUnitNames.length > 0
          ? `\nUnidades já detectadas na primeira leitura (${existingUnitNames.length}): ${existingUnitNames.join(', ')}. Verifique se há OUTRAS unidades/lojas/filiais em qualquer página, tabela ou gráfico e retorne a LISTA COMPLETA com TODAS as unidades (as já encontradas + todas as faltantes).`
          : '';

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (
        (mode === 'pdf' || mode === 'image') &&
        mediaPayload &&
        typeof mediaPayload.base64Data === 'string' &&
        typeof mediaPayload.mimeType === 'string'
      ) {
        parts.push({
          inlineData: {
            mimeType:
              mediaPayload.mimeType === 'image/jpg' ? 'image/jpeg' : mediaPayload.mimeType,
            data: mediaPayload.base64Data,
          },
        });
      }

      parts.push({
        text: `VARREDURA EXAUSTIVA DE UNIDADES — AIA OS V1.0
Arquivo: "${fileName || 'relatorio'}"
Sua ÚNICA tarefa agora é percorrer 100% do documento (todas as páginas do PDF, todos os gráficos/tabelas da imagem ou todas as linhas da planilha) e extrair TODAS as lojas, filiais ou unidades existentes sem omitir absolutamente NENHUMA.${alreadyFoundText}

${mode === 'tabular' ? `Resumo estrutural das unidades:\n${csvSummary || ''}\n\nAmostra:\n${String(sampleRowsText || '').slice(0, 26000)}` : ''}

Regras:
- Extraia ESTRITAMENTE E EXCLUSIVAMENTE as lojas/filiais reais informadas neste documento atual.
- NUNCA invente lojas que não estejam no arquivo e NUNCA inclua linhas de "Total", "Total Geral", "Consolidado", "Rede", "Média", "Geral" ou "Benchmark" como se fossem uma loja.
- Mantenha os nomes e códigos exatos.
- Retorne TODAS as unidades reais encontradas no documento atual (mesmo se forem 1, 5, 10, 20 ou 40 unidades).`,
      });

      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_ANALYZER,
          responseMimeType: 'application/json',
          responseSchema: MAP_UNITS_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Varredura de unidades retornou vazio.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({ unidades: sanitizeExtractedUnits(parsed.unidades) });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/unit-audit', async (req, res) => {
    try {
      const { unit, analysisSummary, unitRawRows, mediaPayload } = req.body ?? {};
      if (!unit || typeof unit.nome !== 'string') {
        res.status(400).json({ error: 'Unidade alvo não informada para auditoria.' });
        return;
      }

      const ai = getGeminiClient();
      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (
        mediaPayload &&
        typeof mediaPayload.base64Data === 'string' &&
        typeof mediaPayload.mimeType === 'string'
      ) {
        parts.push({
          inlineData: {
            mimeType:
              mediaPayload.mimeType === 'image/jpg' ? 'image/jpeg' : mediaPayload.mimeType,
            data: mediaPayload.base64Data,
          },
        });
      }

      parts.push({
        text: `Execute uma AUDITORIA INDIVIDUAL PROFUNDA do AIA OS V1.0 focada EXCLUSIVAMENTE na unidade "${unit.nome}" (Código: ${unit.codigo || '—'}).

Dados mapeados desta unidade:
${JSON.stringify(unit, null, 2)}

Contexto comparativo da rede:
${typeof analysisSummary === 'string' ? analysisSummary.slice(0, 3000) : 'Não informado'}

Registros brutos filtrados desta unidade (se planilha):
${typeof unitRawRows === 'string' && unitRawRows.trim() ? unitRawRows.slice(0, 12000) : 'Consultar diretamente a imagem/PDF anexada.'}

Regra máxima: DADOS ANTES DE OPINIÕES. Não invente valores; use somente os números desta unidade e sua posição frente à rede. Produza diagnóstico cirúrgico, pauta direta pronta para enviar ao gerente da unidade e ações imediatas no formato Problema -> Evidência -> Ação -> Resultado esperado.`,
      });

      const response = await generateWithFallback(ai, {
        contents: { parts },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_ANALYZER,
          responseMimeType: 'application/json',
          responseSchema: UNIT_AUDIT_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'A IA retornou resposta vazia na auditoria da unidade.' });
        return;
      }

      res.json({ audit: JSON.parse(rawText) });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const {
        analysis,
        sourceContext,
        mediaPayload,
        imagePayload,
        history,
        message,
        unitScope,
      } = req.body ?? {};

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Digite uma pergunta para consultar o AIA.' });
        return;
      }

      const ai = getGeminiClient();

      const unitInstruction =
        typeof unitScope === 'string' && unitScope.trim()
          ? `\n>>> ESCOPO INDIVIDUAL ATIVO: Responda com foco exclusivo na unidade "${unitScope.trim()}" (comparando com a média da rede apenas quando ajudar a contextualizar).`
          : '';

      const contextText = `=== CONTEXTO DO RELATÓRIO CARREGADO NO AIA OS ===
Análise estruturada atual (JSON):
${JSON.stringify(analysis ?? {}, null, 2)}

Dados e estatísticas da fonte original:
${typeof sourceContext === 'string' ? sourceContext.slice(0, 18000) : 'Não informado'}${unitInstruction}
================================================`;

      const priorHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: 'user' | 'model'; text: string } =>
                item &&
                (item.role === 'user' || item.role === 'model') &&
                typeof item.text === 'string' &&
                item.text.trim().length > 0
            )
            .slice(-12)
        : [];

      const initialUserParts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      const activeMedia = mediaPayload || imagePayload;
      if (
        activeMedia &&
        typeof activeMedia.base64Data === 'string' &&
        typeof activeMedia.mimeType === 'string'
      ) {
        const normalizedMime =
          activeMedia.mimeType === 'image/jpg' ? 'image/jpeg' : activeMedia.mimeType;
        initialUserParts.push({
          inlineData: {
            mimeType: normalizedMime,
            data: activeMedia.base64Data,
          },
        });
      }

      initialUserParts.push({ text: contextText });

      const contents = [
        { role: 'user', parts: initialUserParts },
        {
          role: 'model',
          parts: [
            {
              text: 'SENTINELA LP // COPILOTO DE TURNO ativo. Base operacional e unidades carregadas para consulta direta 80/20.',
            },
          ],
        },
        ...priorHistory.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
        {
          role: 'user',
          parts: [{ text: message.trim() }],
        },
      ];

      const response = await generateWithFallback(ai, {
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION_CHAT,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.LOW,
          },
        },
      });

      const replyText = (response.text ?? '').trim();
      if (!replyText) {
        res.status(502).json({ error: 'Não foi possível gerar resposta no momento.' });
        return;
      }

      res.json({ reply: replyText });
    } catch (error) {
      const formatted = formatApiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AIA OS server running on http://0.0.0.0:${PORT}`);
  });
}

createServer();
