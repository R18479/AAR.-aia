import {
  Building2,
  CheckSquare,
  LayoutDashboard,
  MessageSquare,
  Radar,
} from 'lucide-react';
import type { NavTab } from './TopBar';

interface MobileBottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  unitsCount?: number;
  pendingActionsCount?: number;
}

const ITEMS: Array<{
  id: NavTab;
  label: string;
  Icon: typeof LayoutDashboard;
}> = [
  { id: 'painel', label: 'Painel', Icon: LayoutDashboard },
  { id: 'unidades', label: 'Unidades', Icon: Building2 },
  { id: 'radar', label: 'Radar', Icon: Radar },
  { id: 'plano', label: 'Plano', Icon: CheckSquare },
  { id: 'chat', label: 'Chat', Icon: MessageSquare },
];

export function MobileBottomNav({
  activeTab,
  onSelectTab,
  unitsCount = 0,
  pendingActionsCount = 0,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Navegação mobile"
      className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-cyan-500/20 bg-[#060B15]/95 backdrop-blur-xl pb-safe md:hidden"
    >
      <div className="grid h-15 grid-cols-5 items-center">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`relative flex min-h-[48px] flex-col items-center justify-center gap-1 transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-400 ${
                isActive ? 'text-cyan-300' : 'text-slate-400'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-8 rounded-full bg-cyan-400"
                />
              )}
              <div className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {id === 'unidades' && unitsCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 font-mono text-[10px] font-bold text-cyan-300 tabular">
                    {unitsCount}
                  </span>
                )}
                {id === 'plano' && pendingActionsCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 font-mono text-[10px] font-bold text-amber-300 tabular">
                    {pendingActionsCount}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium tracking-tight leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
