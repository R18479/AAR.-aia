import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Loader2,
  Radio,
  Send,
  Shield,
  Trash2,
} from 'lucide-react';
import type { ChatMessage, UnitProfile } from '../types/analytics';

interface ContextualChatProps {
  messages: ChatMessage[];
  suggestedQuestions: string[];
  units: UnitProfile[];
  activeUnitScope: UnitProfile | null;
  onChangeUnitScope: (unitId: string | null) => void;
  isSending: boolean;
  error: string | null;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
  compact?: boolean;
}

function renderFormattedLine(line: string, lineIdx: number) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span key={lineIdx}>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={idx} className="font-semibold text-slate-50">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}

function FormattedMessage({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-sm leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;
        const isBullet = /^[-*•]\s+/.test(trimmed);
        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400"
              />
              <span>
                {renderFormattedLine(trimmed.replace(/^[-*•]\s+/, ''), idx)}
              </span>
            </div>
          );
        }
        return <p key={idx}>{renderFormattedLine(line, idx)}</p>;
      })}
    </div>
  );
}

export function ContextualChat({
  messages,
  suggestedQuestions,
  units,
  activeUnitScope,
  onChangeUnitScope,
  isSending,
  error,
  onSendMessage,
  onClearChat,
  compact = false,
}: ContextualChatProps) {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const quickCommands = activeUnitScope
    ? [
        {
          label: 'Resumo Rádio/WhatsApp',
          prompt: `Resuma os pontos críticos de ${activeUnitScope.nome} em formato ultracurto para passar no rádio/WhatsApp ao gerente agora.`,
        },
        {
          label: 'Ofensores 80/20',
          prompt: `Aplique Pareto 80/20 em ${activeUnitScope.nome}: quais os 2 maiores ofensores de perda ou ruptura aqui?`,
        },
        {
          label: 'Checagem P2 / P3 / CFTV',
          prompt: `Com base nos desvios de ${activeUnitScope.nome}, o que devo auditar imediatamente em P2 recebimento, P3 frente de caixa, depósito e CFTV?`,
        },
      ]
    : [
        {
          label: 'Resumo Rádio/WhatsApp',
          prompt:
            'Resuma os maiores desvios da rede em formato ultracurto para passar no rádio/WhatsApp do turno.',
        },
        {
          label: 'Top Ofensores 80/20',
          prompt:
            'Aplique a regra 80/20 (Pareto): quais unidades e setores concentram a maior parte das perdas e rupturas agora?',
        },
        {
          label: 'Checagem P2 / P3 / CFTV',
          prompt:
            'Onde estão os maiores indícios de falha em P2 recebimento, P3 frente de caixa, depósito ou CFTV neste relatório?',
        },
      ];

  const effectivePrompts = activeUnitScope
    ? [
        `Quais os maiores ofensores de perda e ruptura em ${activeUnitScope.nome}?`,
        `Resuma a cobrança para o gerente de ${activeUnitScope.nome} enviar no WhatsApp.`,
        `Como ${activeUnitScope.nome} está frente às demais unidades da rede?`,
      ]
    : suggestedQuestions;

  return (
    <section
      className={`hud-panel flex flex-col overflow-hidden ${
        compact
          ? 'h-[660px]'
          : 'h-[calc(100dvh-11.5rem)] min-h-[480px] md:h-[700px]'
      }`}
    >
      {/* Header: SENTINELA LP // COPILOTO DE TURNO + Unit Scope Selector */}
      <div className="space-y-3 border-b border-slate-800/80 px-4 py-3.5 sm:px-5 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Shield className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
              <h2 className="font-display text-sm font-bold tracking-wide text-slate-50 truncate sm:text-base">
                SENTINELA LP <span className="text-cyan-400">//</span> COPILOTO DE TURNO
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400 truncate">
              {activeUnitScope
                ? `Escopo individual: ${activeUnitScope.nome}`
                : 'Prevenção de Perdas 80/20 · P2, P3, Loja, Depósito e CFTV'}
            </p>
          </div>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              title="Limpar conversa"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-800 px-3 text-xs text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-200 shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        {/* Unit Scope Switcher inside Chat */}
        {units.length > 0 && (
          <div className="flex items-center gap-2">
            <Building2
              className="h-4 w-4 shrink-0 text-cyan-400"
              aria-hidden="true"
            />
            <select
              aria-label="Selecionar escopo de unidade no Sentinela LP"
              value={activeUnitScope?.id ?? ''}
              onChange={(e) =>
                onChangeUnitScope(e.target.value ? e.target.value : null)
              }
              className="h-10 flex-1 rounded-xl border border-slate-700 bg-[#060B16] px-3 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="">Toda a Rede ({units.length} unidades mapeadas)</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome} · Risco {u.scoreRisco}/100 ({u.nivelRisco})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Messages Stream */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5">
        {messages.length === 0 ? (
          <div className="space-y-4 py-1">
            <div className="flex items-start gap-3 text-xs leading-relaxed text-slate-300 sm:text-sm">
              <Radio
                className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400"
                aria-hidden="true"
              />
              <p>
                {activeUnitScope
                  ? `Foco travado em ${activeUnitScope.nome}. Envie uma pergunta direta sobre quebras, ruptura, P2/P3 ou peça um resumo imediato para o rádio/WhatsApp.`
                  : 'Sentinela LP conectado aos dados da tela. Faça perguntas diretas ou acompanhamentos de turno — respostas 80/20 sem enrolação.'}
              </p>
            </div>

            {effectivePrompts.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="font-mono text-[11px] text-amber-300/90">
                  {activeUnitScope
                    ? `Consultas rápidas — ${activeUnitScope.nome}`
                    : 'Consultas sugeridas para o turno'}
                </p>
                <div className="flex flex-col gap-2">
                  {effectivePrompts.map((question, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isSending}
                      onClick={() => onSendMessage(question)}
                      className="min-h-[44px] rounded-xl border border-slate-800 bg-[#060B16] px-3.5 py-2.5 text-left text-xs leading-snug text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-cyan-200 active:bg-cyan-400/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:opacity-50"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="mb-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500 tabular">
                  <span>{isUser ? 'Turno' : 'SENTINELA LP'}</span>
                  {msg.unitScope && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-cyan-400/90">{msg.unitScope}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{msg.timestamp}</span>
                </div>
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 ${
                    isUser
                      ? 'rounded-tr-sm border border-cyan-400/40 bg-cyan-400/12 text-cyan-50'
                      : 'rounded-tl-sm border border-slate-800 bg-[#060B16] text-slate-200'
                  }`}
                >
                  {isUser ? (
                    <p className="text-sm leading-relaxed">{msg.text}</p>
                  ) : (
                    <FormattedMessage text={msg.text} />
                  )}
                </div>
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex items-center gap-2 font-mono text-xs text-cyan-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            <span>
              {activeUnitScope
                ? `Sentinela LP cruzando dados de ${activeUnitScope.nome}...`
                : 'Sentinela LP analisando ofensores 80/20...'}
            </span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {error}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Tactical Quick Shift Commands + Input Bar */}
      <div className="border-t border-slate-800/80 bg-[#060B16] p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {quickCommands.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              disabled={isSending}
              onClick={() => onSendMessage(cmd.prompt)}
              className="h-8 rounded-lg border border-slate-800 bg-[#0B1220] px-2.5 text-[11px] font-medium text-amber-200/90 transition-colors hover:border-amber-400/50 hover:text-amber-100 disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {cmd.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isSending}
            placeholder={
              activeUnitScope
                ? `Pergunte ao Sentinela sobre ${activeUnitScope.nome}...`
                : 'Ex.: Filtra maiores riscos ou resume pro rádio/WhatsApp...'
            }
            aria-label="Digite sua pergunta ao Sentinela LP"
            className="h-11 flex-1 rounded-xl border border-slate-700 bg-[#0B1322] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSending || !input.trim()}
            aria-label="Enviar mensagem"
            className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-cyan-400/70 bg-cyan-400/15 px-4 text-xs font-semibold text-cyan-100 transition-all hover:bg-cyan-400/25 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      </div>
    </section>
  );
}
