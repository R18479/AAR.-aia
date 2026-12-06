import { Plus } from 'lucide-react';

export type NavTab = 'painel' | 'unidades' | 'radar' | 'plano' | 'chat';

interface TopBarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onNewAnalysis: () => void;
  hasActiveAnalysis: boolean;
  unitsCount?: number;
}

export function TopBar({
  activeTab,
  onSelectTab,
  onNewAnalysis,
  hasActiveAnalysis,
  unitsCount = 0,
}: TopBarProps) {
  const navItems: Array<{ id: NavTab; label: string }> = [
    { id: 'painel', label: 'Painel' },
    {
      id: 'unidades',
      label: unitsCount > 0 ? `Unidades (${unitsCount})` : 'Unidades',
    },
    { id: 'radar', label: 'Radar' },
    { id: 'plano', label: 'Plano' },
    { id: 'chat', label: 'Chat AIA' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 h-14 border-b border-cyan-500/20 bg-[#050810]/92 backdrop-blur-lg md:h-16">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line AIA wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('painel')}
          className="inline-flex min-h-[44px] items-center font-display text-lg font-bold tracking-[0.14em] text-slate-50 transition-colors hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 sm:text-xl"
        >
          AIA<span className="ml-1.5 text-cyan-400">OS</span>
        </button>

        {/* Zone 2: 5 clean single-line desktop navigation links */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-6 md:flex"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            const disabled = !hasActiveAnalysis && item.id !== 'painel';
            return (
              <button
                key={item.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 tabular focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  disabled
                    ? 'cursor-not-allowed text-slate-600'
                    : isActive
                      ? 'text-cyan-300'
                      : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && hasActiveAnalysis && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full bg-cyan-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary touch CTA */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex h-10 min-h-[40px] items-center gap-1.5 rounded-xl border border-cyan-400/70 bg-cyan-400/12 px-3.5 text-xs font-semibold tracking-wide text-cyan-100 transition-all hover:bg-cyan-400/22 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Nova Análise</span>
          </button>
        </div>
      </div>
    </header>
  );
}
