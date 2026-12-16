import { useEffect, useRef, type CSSProperties } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { ChestTier } from '../lib/types';
import { playSfx } from '../lib/sfx';
import { Modal } from './Modal';
import { ChestArt } from './ChestArt';

interface ChestDropModalProps {
  tier: ChestTier;
  charmUsed: boolean;
  remaining: number;
  uiSounds: boolean;
  onOpen: () => void;
  onLater: () => void;
}

export function ChestDropModal({ tier, charmUsed, remaining, uiSounds, onOpen, onLater }: ChestDropModalProps) {
  const soundRef = useRef(uiSounds);
  soundRef.current = uiSounds;
  const golden = tier === 'golden';

  useEffect(() => {
    playSfx('chest', soundRef.current);
  }, []);

  return (
    <Modal onClose={onLater} labelledBy="chest-drop-title" className="modal-chestdrop">
      <div className={`chest-drop ${golden ? 'is-golden' : ''}`}>
        <div className="chest-drop-rays" aria-hidden="true" />
        <div className="chest-drop-sparks" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        <div className="chest-drop-art">
          <ChestArt tier={tier} />
        </div>
        <span className="kicker">
          <Sparkles size={14} /> {golden ? 'GOLDEN CHEST FOUND' : 'CHEST FOUND'}
        </span>
        <h2 id="chest-drop-title">{golden ? 'A Golden Chest!' : 'A chest popped out!'}</h2>
        <p>
          {golden
            ? 'Golden Chests hold bigger loot: more shards, more auditions and a bigger jackpot.'
            : 'New sounds can drop a chest. Open it for shards, XP or extra auditions.'}
        </p>
        {charmUsed && (
          <span className="chest-charm-note">
            <Sparkles size={13} /> Your Golden Charm turned this chest Golden.
          </span>
        )}
        <div className="chest-drop-actions">
          <button type="button" className="btn btn-lime" onClick={onOpen} autoFocus>
            Open chest <ArrowRight size={17} />
          </button>
          <button type="button" className="btn btn-ghost" onClick={onLater}>
            Keep for later
          </button>
        </div>
        <small className="chest-drop-note">
          {remaining} {remaining === 1 ? 'chest' : 'chests'} waiting in the Shop.
        </small>
      </div>
    </Modal>
  );
}
