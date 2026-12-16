import {
  ArrowRight,
  LogOut,
  Package,
  Search,
  ShoppingBag,
  Trophy,
  UserRound,
} from 'lucide-react';
import type { UserProfile, View } from '../lib/types';
import type { LevelInfo } from '../lib/util';
import {
  MAX_CRATE_SLOTS,
  MAX_PACK_SECONDS,
  orderProgress,
  packSecondsUsed,
} from '../lib/game';
import { avatarGradient, formatSeconds, initials } from '../lib/util';
import { Brand } from './Logo';

interface SidebarProps {
  profile: UserProfile;
  level: LevelInfo;
  view: View;
  claimableQuests: number;
  onNavigate: (view: View) => void;
  onLogout: () => void;
}

export function Sidebar({ profile, level, view, claimableQuests, onNavigate, onLogout }: SidebarProps) {
  const slots = profile.crate.length;
  const seconds = packSecondsUsed(profile);
  const orderReady = Boolean(orderProgress(profile)?.complete);
  const chests = profile.chests.standard + profile.chests.golden;
  const [gradA, gradB] = avatarGradient(profile.username);

  const items: { view: View; label: string; sub: string; icon: typeof Search; badge?: string; alert?: boolean }[] = [
    { view: 'dig', label: 'Dig', sub: 'Find new sounds', icon: Search },
    {
      view: 'crate',
      label: 'Crate',
      sub: 'Build your pack',
      icon: Package,
      badge: orderReady ? 'Seal!' : slots > 0 ? `${slots}/${MAX_CRATE_SLOTS}` : undefined,
      alert: orderReady,
    },
    {
      view: 'shop',
      label: 'Shop',
      sub: 'Spend your shards',
      icon: ShoppingBag,
      badge: chests > 0 ? (chests > 9 ? '9+' : String(chests)) : undefined,
      alert: chests > 0,
    },
    {
      view: 'quests',
      label: 'Quests',
      sub: 'Daily loot & badges',
      icon: Trophy,
      badge: claimableQuests > 0 ? String(claimableQuests) : undefined,
      alert: claimableQuests > 0,
    },
    { view: 'profile', label: 'Profile', sub: 'Ranks & stats', icon: UserRound },
  ];

  return (
    <aside className="sidebar">
      <button type="button" className="sidebar-brand" onClick={() => onNavigate('dig')} aria-label="Circuit Crate home">
        <Brand />
      </button>

      <nav className="side-nav" aria-label="Main navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.view;
          return (
            <button
              key={item.view}
              type="button"
              className={`nav-item ${active ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.view)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-icon">
                <Icon size={19} />
              </span>
              <span className="nav-copy">
                <strong>{item.label}</strong>
                <small>{item.sub}</small>
              </span>
              {item.badge && (
                <span className={`nav-badge ${item.alert ? 'is-alert' : ''}`}>{item.badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-spacer" />

      <div className="side-pack-card">
        <span className="eyebrow">YOUR CIRCUIT PACK</span>
        <strong className="side-pack-name" title={profile.packName}>{profile.packName}</strong>
        <div className="side-meter">
          <div className="side-meter-row">
            <span>Slots</span>
            <span>{slots} / {MAX_CRATE_SLOTS}</span>
          </div>
          <div className="mini-bar"><i style={{ width: `${Math.min(100, (slots / MAX_CRATE_SLOTS) * 100)}%` }} /></div>
        </div>
        <div className="side-meter">
          <div className="side-meter-row">
            <span>Time</span>
            <span>{formatSeconds(seconds)} / {MAX_PACK_SECONDS}s</span>
          </div>
          <div className="mini-bar"><i style={{ width: `${Math.min(100, (seconds / MAX_PACK_SECONDS) * 100)}%` }} /></div>
        </div>
        <button type="button" className="side-pack-link" onClick={() => onNavigate('crate')}>
          Open crate <ArrowRight size={15} />
        </button>
      </div>

      <div className="side-user">
        <button type="button" className="side-user-btn" onClick={() => onNavigate('profile')}>
          <span className="avatar avatar-sm" style={{ background: `linear-gradient(135deg, ${gradA}, ${gradB})` }}>
            {initials(profile.username)}
          </span>
          <span className="side-user-copy">
            <strong>{profile.username}</strong>
            <small>Lv {level.level} · {level.title}</small>
          </span>
        </button>
        <button type="button" className="side-logout" onClick={onLogout} aria-label="Log out" title="Log out">
          <LogOut size={17} />
        </button>
      </div>
    </aside>
  );
}
