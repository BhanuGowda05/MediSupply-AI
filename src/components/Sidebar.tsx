import React from 'react';
import {
  LayoutDashboard,
  Boxes,
  TrendingDown,
  CalendarClock,
  ArrowLeftRight,
  ClipboardList,
  BrainCircuit,
  type LucideIcon,
} from 'lucide-react';

export type NavItemId =
  | 'dashboard'
  | 'inventory'
  | 'stockout-prediction'
  | 'expiry-intelligence'
  | 'redistribution'
  | 'procurement-planning'
  | 'ai-decision-intelligence';

export interface NavItem {
  id: NavItemId;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'stockout-prediction', label: 'Stockout Prediction', icon: TrendingDown },
  { id: 'expiry-intelligence', label: 'Expiry Intelligence', icon: CalendarClock },
  { id: 'redistribution', label: 'Redistribution', icon: ArrowLeftRight },
  { id: 'procurement-planning', label: 'Procurement Planning', icon: ClipboardList },
  { id: 'ai-decision-intelligence', label: 'AI Decision Intelligence', icon: BrainCircuit },
];

interface SidebarProps {
  activeItem: NavItemId;
  onSelectItem: (id: NavItemId) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeItem,
  onSelectItem,
  isOpen,
  onClose,
}) => {
  const handleSelect = (id: NavItemId) => {
    onSelectItem(id);
    onClose();
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary Navigation">
        <div className="sidebar-brand">
          <div className="brand-logo" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 4v16M4 12h16" />
              <rect x="3" y="3" width="18" height="18" rx="4" strokeOpacity="0.45" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-title">MediSupply AI</span>
            <span className="brand-subtitle">Supply Intelligence</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Operations</div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeItem === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={18} className="nav-icon" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" aria-hidden="true" />
          <span>Last-Mile Network Ready</span>
        </div>
      </aside>
    </>
  );
};
