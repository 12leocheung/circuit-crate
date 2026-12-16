import { ArrowRight, Sparkles, Star } from 'lucide-react';
import { AUDITION_LEVEL_BONUS_MAX, type LevelUpInfo } from '../lib/game';
import { LEVEL_UP_SHARDS, type LevelInfo } from '../lib/util';
import { Modal } from './Modal';

interface LevelUpModalProps {
  info: LevelUpInfo;
  level: LevelInfo;
  onClose: () => void;
}

export function LevelUpModal({ info, level, onClose }: LevelUpModalProps) {
  return (
    <Modal onClose={onClose} labelledBy="levelup-title" className="modal-levelup">
      <div className="levelup">
        <div className="levelup-rays" aria-hidden="true" />
        <div className="levelup-stars" aria-hidden="true">
          <Star size={18} /><Star size={12} /><Star size={22} /><Star size={14} />
        </div>
        <span className="kicker"><Sparkles size={14} /> LEVEL UP</span>
        <div className="levelup-number" aria-hidden="true">{info.level}</div>
        <h2 id="levelup-title">{info.title}</h2>
        {info.newTitle ? (
          <span className="levelup-newtitle"><Star size={14} fill="currentColor" /> New title unlocked</span>
        ) : (
          <span className="levelup-newtitle is-plain">Level {info.level} reached</span>
        )}
        <p className="levelup-copy">
          You earned <strong>+{LEVEL_UP_SHARDS} shards</strong> for leveling up.
          {info.level <= AUDITION_LEVEL_BONUS_MAX + 1 ? ' Your daily audition pool grew by 1.' : ''}{' '}
          Everything is already in your stash.
        </p>
        {level.nextTitle && (
          <p className="levelup-next">
            Next title: <strong>{level.nextTitle}</strong> at Level {level.nextTitleAt}.
          </p>
        )}
        <button type="button" className="btn btn-lime levelup-btn" onClick={onClose} autoFocus>
          Keep digging <ArrowRight size={18} />
        </button>
      </div>
    </Modal>
  );
}
