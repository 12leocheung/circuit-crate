import {
  ArrowRight,
  Check,
  Ear,
  Gem,
  Gift,
  Lock,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import type { ChestTier, CrateKind, UserProfile } from '../lib/types';
import {
  AUDITION_REFILL_AMOUNT,
  AUDITION_REFILL_COST,
  AUDITION_REFILL_MAX,
  CHEST_DROP_DAILY_CAP,
  FLAIRS,
  GOLDEN_CHARM_COST,
  PAID_CRATE_COST,
  RARE_CRATE_COST,
  chestsFoundToday,
  refillsLeftToday,
} from '../lib/game';
import type { GameActions } from '../hooks/useGame';
import { ChestArt } from './ChestArt';

type ShopActions = Pick<GameActions, 'buyAuditions' | 'buyGoldenCharm' | 'buyFlair' | 'equipFlair'>;

interface ShopViewProps {
  profile: UserProfile;
  actions: ShopActions;
  onOpenChest: (tier: ChestTier) => void;
  onBuyCrate: (kind: CrateKind) => void;
  onGoDig: () => void;
}

export function ShopView({ profile, actions, onOpenChest, onBuyCrate, onGoDig }: ShopViewProps) {
  const shards = profile.shards;
  const standard = profile.chests.standard;
  const golden = profile.chests.golden;
  const found = chestsFoundToday(profile);
  const refillsLeft = refillsLeftToday(profile);
  const canBuyAuditions = shards >= AUDITION_REFILL_COST && refillsLeft > 0;
  const canBuyCharm = shards >= GOLDEN_CHARM_COST && !profile.goldenCharm;

  return (
    <section className="shop-view">
      <div className="page-head shop-head">
        <div className="page-head-copy">
          <span className="kicker"><ShoppingBag size={14} /> SHARD SHOP</span>
          <h1>Spend your shards. <span className="hl">Dig with an edge.</span></h1>
          <p>
            Shards are your credits. Earn them from new saves, quests, pack orders and chests. Spend
            them here on chests, crates, boosts and titles. No real money, ever.
          </p>
        </div>
        <div className="shop-balance" aria-label={`${shards} shards to spend`}>
          <span className="shop-balance-icon"><Gem size={22} /></span>
          <div>
            <strong>{shards}</strong>
            <span>shards to spend</span>
          </div>
        </div>
      </div>

      <section className="shop-section" aria-labelledby="shop-chests-title">
        <div className="section-head">
          <div>
            <span className="kicker"><ShoppingBag size={14} /> DIG CHESTS</span>
            <h2 id="shop-chests-title">Pop open your chests.</h2>
          </div>
          <span className="shop-pill">{found} / {CHEST_DROP_DAILY_CAP} found today</span>
        </div>

        <div className="shop-chest-grid">
          <article className={`shop-chest-card ${standard > 0 ? 'is-ready' : 'is-empty'}`}>
            <div className="shop-chest-art-wrap"><ChestArt tier="standard" /></div>
            <div className="shop-chest-copy">
              <div className="shop-chest-head">
                <h3>Standard Chest</h3>
                <span className="shop-chest-count">×{standard}</span>
              </div>
              <p>Shards, XP or +1 audition. Small chance of a 60-shard jackpot.</p>
              <button
                type="button"
                className={`btn btn-sm ${standard > 0 ? 'btn-lime' : 'btn-outline'}`}
                disabled={standard === 0}
                onClick={() => onOpenChest('standard')}
              >
                {standard > 0 ? <><Sparkles size={15} /> Open chest</> : <><Lock size={14} /> None yet</>}
              </button>
            </div>
          </article>

          <article className={`shop-chest-card is-golden ${golden > 0 ? 'is-ready' : 'is-empty'}`}>
            <div className="shop-chest-art-wrap"><ChestArt tier="golden" /></div>
            <div className="shop-chest-copy">
              <div className="shop-chest-head">
                <h3>Golden Chest</h3>
                <span className="shop-chest-count">×{golden}</span>
              </div>
              <p>Bigger shards, +2 auditions and a 150-shard jackpot. Rare drops are Golden.</p>
              <button
                type="button"
                className={`btn btn-sm ${golden > 0 ? 'btn-lime' : 'btn-outline'}`}
                disabled={golden === 0}
                onClick={() => onOpenChest('golden')}
              >
                {golden > 0 ? <><Sparkles size={15} /> Open Golden Chest</> : <><Lock size={14} /> None yet</>}
              </button>
            </div>
          </article>
        </div>

        <p className="shop-hint">
          <Sparkles size={14} />
          <span>
            New auditions in Dig can drop a chest. Replays cannot. Only {CHEST_DROP_DAILY_CAP} chests drop
            per day, so luck comes from finding new sounds, not from non-stop scrolling.
          </span>
          <button type="button" className="text-btn shop-dig-link" onClick={onGoDig}>
            Dig for more <ArrowRight size={13} />
          </button>
        </p>
      </section>

      <section className="shop-section" aria-labelledby="shop-crates-title">
        <div className="section-head">
          <div>
            <span className="kicker"><Gift size={14} /> CRATES</span>
            <h2 id="shop-crates-title">New sounds. Already revealed.</h2>
          </div>
          <span className="shop-pill">Free crate every day in Dig</span>
        </div>

        <div className="shop-grid">
          <article className="shop-card">
            <div className="shop-card-top">
              <span className="shop-card-icon"><Gift size={22} /></span>
              <span className="shop-tag">No audition needed</span>
            </div>
            <h3>Mystery Crate</h3>
            <p>One random sound from the library, opened and revealed for you.</p>
            <div className="shop-card-foot">
              <span className="shop-price"><Gem size={13} /> {PAID_CRATE_COST} shards</span>
              <button
                type="button"
                className="btn btn-outline btn-sm shop-buy-btn"
                disabled={shards < PAID_CRATE_COST}
                onClick={() => onBuyCrate('extra')}
              >
                Open crate
              </button>
            </div>
          </article>

          <article className="shop-card is-featured">
            <div className="shop-card-top">
              <span className="shop-card-icon"><Star size={22} /></span>
              <span className="shop-tag is-gold">Guaranteed Rare+</span>
            </div>
            <h3>Rare Crate</h3>
            <p>A random sound that is Rare, Epic or Legendary. A sharp find for your pack order.</p>
            <div className="shop-card-foot">
              <span className="shop-price"><Gem size={13} /> {RARE_CRATE_COST} shards</span>
              <button
                type="button"
                className="btn btn-lime btn-sm shop-buy-btn"
                disabled={shards < RARE_CRATE_COST}
                onClick={() => onBuyCrate('rare')}
              >
                Open Rare Crate
              </button>
            </div>
          </article>
        </div>
      </section>

      <section className="shop-section" aria-labelledby="shop-boosts-title">
        <div className="section-head">
          <div>
            <span className="kicker"><Ear size={14} /> BOOSTS</span>
            <h2 id="shop-boosts-title">More digs. Better chests.</h2>
          </div>
        </div>

        <div className="shop-grid">
          <article className="shop-card">
            <div className="shop-card-top">
              <span className="shop-card-icon"><Ear size={22} /></span>
              <span className="shop-tag">{refillsLeft} of {AUDITION_REFILL_MAX} refills left today</span>
            </div>
            <h3>Audition Refill</h3>
            <p>Add +{AUDITION_REFILL_AMOUNT} auditions today. Each new sound costs 1 audition. Replays are free.</p>
            <div className="shop-card-foot">
              <span className="shop-price"><Gem size={13} /> {AUDITION_REFILL_COST} shards</span>
              <button
                type="button"
                className="btn btn-outline btn-sm shop-buy-btn"
                disabled={!canBuyAuditions}
                onClick={() => actions.buyAuditions()}
              >
                {refillsLeft === 0 ? 'Daily limit reached' : `Buy +${AUDITION_REFILL_AMOUNT} auditions`}
              </button>
            </div>
          </article>

          <article className={`shop-card ${profile.goldenCharm ? 'is-active' : ''}`}>
            <div className="shop-card-top">
              <span className="shop-card-icon"><Sparkles size={22} /></span>
              <span className="shop-tag is-gold">Next chest = Golden</span>
            </div>
            <h3>Golden Charm</h3>
            <p>Your next chest found in Dig becomes a Golden Chest. It stays ready until a chest drops.</p>
            <div className="shop-card-foot">
              <span className="shop-price"><Gem size={13} /> {GOLDEN_CHARM_COST} shards</span>
              {profile.goldenCharm ? (
                <button type="button" className="btn btn-ghost btn-sm shop-buy-btn" disabled>
                  <Check size={15} /> Charm ready
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline btn-sm shop-buy-btn"
                  disabled={!canBuyCharm}
                  onClick={() => actions.buyGoldenCharm()}
                >
                  Buy charm
                </button>
              )}
            </div>
          </article>
        </div>
      </section>

      <section className="shop-section" aria-labelledby="shop-titles-title">
        <div className="section-head">
          <div>
            <span className="kicker"><Star size={14} /> TITLES</span>
            <h2 id="shop-titles-title">Wear your shards with pride.</h2>
          </div>
        </div>

        <div className="shop-flair-grid">
          {FLAIRS.map((def) => {
            const owned = profile.flairOwned.includes(def.id);
            const worn = profile.flairActive === def.id;
            const affordable = shards >= def.price;
            return (
              <article key={def.id} className={`shop-card shop-flair-card ${worn ? 'is-worn' : ''}`}>
                <div className="shop-card-top">
                  <span className={`flair-pill flair-${def.id}`}>
                    <Star size={12} fill="currentColor" /> {def.name}
                  </span>
                  {worn && <span className="shop-tag is-owned"><Check size={11} /> Worn</span>}
                </div>
                <p>{def.blurb}</p>
                <div className="shop-card-foot">
                  {worn ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm shop-buy-btn"
                      onClick={() => actions.equipFlair(null)}
                    >
                      Take off
                    </button>
                  ) : owned ? (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm shop-buy-btn"
                      onClick={() => actions.equipFlair(def.id)}
                    >
                      Wear title
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-lime btn-sm shop-buy-btn"
                      disabled={!affordable}
                      onClick={() => actions.buyFlair(def.id)}
                    >
                      Buy <span className="shop-price"><Gem size={12} /> {def.price}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <p className="shop-rules">
        <strong>Earn shards:</strong> save new sounds, claim quests, seal pack orders, open chests and level up.
        <span>·</span>
        <strong>Spend shards:</strong> here in the Shop.
      </p>
    </section>
  );
}
