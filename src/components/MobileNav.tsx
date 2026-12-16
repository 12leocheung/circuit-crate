import { Package, Search, ShoppingBag, Trophy, UserRound } from 'lucide-react';
import type { View } from '../lib/types';

interface MobileNavProps {
  view: View;
  claimableQuests: number;
  crateCount: number;
  chestCount: number;
  onNavigate: (view: View) => void;
}

export function MobileNav({ view, claimableQuests, crateCount, chestCount, onNavigate }: MobileNavProps) {
  const items: { view: View; label: string; icon: typeof Search; badge?: string; alert?: boolean }[] = [
    { view: 'dig', label: 'Dig', icon: Search },
    { view: 'crate', label: 'Crate', icon: Package, badge: crateCount > 0 ? String(crateCount) : undefined },
    {
      view: 'shop',
      label: 'Shop',
      icon: ShoppingBag,
      badge: chestCount > 0 ? (chestCount > 9 ? '9+' : String(chestCount)) : undefined,
      alert: chestCount > 0,
    },
    { view: 'quests', label: 'Quests', icon: Trophy, badge: claimableQuests > 0 ? String(claimableQuests) : undefined, alert: claimableQuests > 0 },
    { view: 'profile', label: 'Profile', icon: UserRound },
  ];

  return (
    <nav className="mobile-nav" aria-label="Main navigation">
      {items.map((item) => {
        const Icon = item.icon;
        const active = view === item.view;
        return (
          <button
            key={item.view}
            type="button"
            className={`mobile-nav-item ${active ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.view)}
            aria-current={active ? 'page' : undefined}
          >
            <span className="mobile-nav-icon">
              <Icon size={20} />
              {item.badge && <span className={`mobile-badge ${item.alert ? 'is-alert' : ''}`}>{item.badge}</span>}
            </span>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
