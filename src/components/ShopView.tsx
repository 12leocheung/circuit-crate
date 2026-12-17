import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Clover,
  Ear,
  Gem,
  Gift,
  Lock,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import type { ChestTier, CrateKind, UserProfile } from '../lib/types';
import {
  AUDITION_REFILL_AMOUNT,
  CHEST_PRICES,
  CLUB_TIERS,
  FLAIRS,
  PAID_CRATE_COST,
  RARE_CRATE_COST,
  chestDropCap,
  chestPrice,
  chestsFoundToday,
  charmPrice,
  clubProgress,
  cratePrice,
  dealForDay,
  refillLimit,
  refillPrice,
  refillsLeftToday,
} from '../lib/game';
import type { GameActions } from '../hooks/useGame';
import { dayKey, formatCountdown, msUntilNextMidnight } from '../lib/util';
import { ChestArt } from './ChestArt';

type ShopActions = Pick<GameActions, 'buyAuditions' | 'buyGoldenCharm' | 'buyFlair' | 'buyChest' | 'equipFlair'>;

interface ShopViewProps {
  profile: UserProfile;
  actions: ShopActions;
  onOpenChest: (tier: ChestTier) => void;
  onBuyCrate: (kind: CrateKind) => void;
  onSpin: () => void;
  onGoDig: () => void;
}

function Price({ price, base }: { price: number; base?: number }) {
  return (
    <span className="shop-price">
      <Gem size={13} /> {price}
      {base !== undefined && base > price && <s>{base}</s>}
    </span>
  );
}

export function ShopView({ profile, actions, onOpenChest, onBuyCrate, onSpin, onGoDig }: ShopViewProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  const today = dayKey(now);
  const countdown = formatCountdown(msUntilNextMidnight(now));
  const deal = dealForDay(today);
  const shards = profile.shards;
  const standard = profile.chests.standard;
  const golden = profile.chests.golden;
  const chestCap = chestDropCap(profile);
  const found = chestsFoundToday(profile);
  const refillMax = refillLimit(profile);
  const refillsLeft = refillsLeftToday(profile);
  const extraCost = cratePrice('extra', today);
  const rareCost = cratePrice('rare', today);
  const refillCost = refillPrice(today);
  const charmCost = charmPrice(today);
  const standardCost = chestPrice('standard', today);
  const goldenCost = chestPrice('golden', today);
  const canBuyAuditions = shards >= refillCost && refillsLeft > 0;
  const canBuyCharm = shards >= charmCost && !profile.goldenCharm;
  const canBuyStandard = shards >= standardCost;
  const canBuyGolden = shards >= goldenCost;
  const club = clubProgress(profile);
  const spinReady = !profile.daily.spinUsed;
  const saleTitles = FLAIRS.filter((def) => !def.clubOnly);
  const dealBlockedReason =
    deal.kind === 'refill' && refillsLeft === 0
      ? 'Refills used up today'
      : deal.kind === 'charm' && profile.goldenCharm
        ? 'Charm already ready'
        : null;
  const dealAffordable = shards >= deal.price;
  const dealCanBuy = dealAffordable && !dealBlockedReason;
  const dealActionLabel = deal.kind === 'extra' || deal.kind === 'rare' ? 'Open now' : 'Buy now';

  function buyDeal() {
    switch (deal.kind) {
      case 'extra':
        onBuyCrate('extra');
        break;
      case 'rare':
        onBuyCrate('rare');
        break;
      case 'refill':
        actions.buyAuditions();
        break;
      case 'charm':
        actions.buyGoldenCharm();
        break;
      case 'standard-chest':
        actions.buyChest('standard');
        break;
      case 'golden-chest':
        actions.buyChest('golden');
        break;
    }
  }

  return (
    <section className="shop-view">
      <div className="page-head shop-head">
        <div className="page-head-copy">
          <span className="kicker"><ShoppingBag size={14} /> SHARD SHOP</span>
          <h1>Spend your shards. <span className="hl">Dig with an edge.</span></h1>
          <p>
            Shards are your credits. Earn them from new saves, quests, pack orders, chests and the daily spin.
            Spend them here on chests, crates, boosts and titles. No real money, ever.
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

      <div className="shop-daily-row">
        <article className="shop-feature-card shop-deal-card">
          <div className="shop-feature-head">
            <span className="kicker"><Tag size={14} /> TODAY’S DEAL</span>
            <span className="shop-pill deal-timer">Ends in {countdown}</span>
          </div>
          <h2>{deal.name} on sale.</h2>
          <div className="deal-price-row">
            <span className="deal-price"><Gem size={22} /> {deal.price}</span>
            <span className="deal-was">{deal.base} shards</span>
            <span className="deal-save">Save {deal.base - deal.price}</span>
          </div>
          <p>{deal.detail} A new deal lands every day at midnight.</p>
          <div className="shop-feature-foot">
            <button type="button" className="btn btn-lime" disabled={!dealCanBuy} onClick={buyDeal}>
              {dealBlockedReason ?? `${dealActionLabel} · ${deal.price} shards`}
            </button>
            {!dealAffordable && !dealBlockedReason && (
              <small>
                You need {deal.price - shards} more {deal.price - shards === 1 ? 'shard' : 'shards'}.
              </small>
            )}
          </div>
        </article>

        <article className={`shop-feature-card shop-spin-card ${spinReady ? '' : 'is-used'}`}>
          <div className="shop-feature-head">
            <span className="kicker"><Clover size={14} /> DAILY LUCKY SPIN</span>
            <span className="shop-pill">{spinReady ? '1 free spin' : `Next in ${countdown}`}</span>
          </div>
          <h2>One free spin. Every single day.</h2>
          <div className="spin-mini" aria-hidden="true">
            <span className="spin-mini-cell is-gold"><Gem size={20} /></span>
            <span className="spin-mini-cell is-orange"><Gift size={20} /></span>
            <span className="spin-mini-cell is-sky"><Star size={20} /></span>
          </div>
          <p>Three reels, one prize: shards, XP, an extra audition, a whole chest, or the 50-shard jackpot.</p>
          <div className="shop-feature-foot">
            <button type="button" className="btn btn-lime" disabled={!spinReady} onClick={onSpin}>
              {spinReady ? <><Clover size={17} /> Spin for free</> : 'Come back tomorrow'}
            </button>
            <small>{spinReady ? 'No shards needed. Your spin is waiting.' : `A new free spin unlocks in ${countdown}.`}</small>
          </div>
        </article>
      </div>

      <section className="club-card" aria-labelledby="club-title">
        <div className="club-head">
          <div>
            <span className="kicker"><Star size={14} /> CRATE CLUB</span>
            <h2 id="club-title">{club.current ? `Tier ${club.tier}: ${club.current.name}` : 'Newcomer: spend to climb'}</h2>
          </div>
          <span className="shop-pill">Spent {club.spent} shards in the Shop</span>
        </div>
        <div className="club-progress">
          <div className="club-progress-row">
            <span>
              {club.next
                ? `${Math.max(0, club.next.at - club.spent)} more shards to reach ${club.next.name}`
                : 'Top tier reached. Every perk is yours.'}
            </span>
            {club.next && <span>{club.into} / {club.span}</span>}
          </div>
          <div
            className="club-meter"
            role="img"
            aria-label={
              club.next
                ? `Crate Club progress: ${club.into} of ${club.span} shards toward tier ${club.next.tier}`
                : 'Crate Club top tier reached'
            }
          >
            <i style={{ width: `${Math.round(club.ratio * 100)}%` }} />
          </div>
        </div>
        <div className="club-track">
          {CLUB_TIERS.map((def) => {
            const done = profile.clubTier >= def.tier;
            const next = club.next?.tier === def.tier;
            return (
              <div key={def.tier} className={`club-step ${done ? 'is-done' : ''} ${next ? 'is-next' : ''}`}>
                <div className="club-step-top">
                  <strong>{def.name}</strong>
                  {done ? <Check size={13} /> : <small>{def.at}</small>}
                </div>
                <span className="club-step-reward">{def.reward}</span>
              </div>
            );
          })}
        </div>
        <p className="club-note">
          Every shard you spend in the Shop counts. Tiers never reset, and every perk and chest is yours to keep.
        </p>
      </section>

      <section className="shop-section" aria-labelledby="shop-chests-title">
        <div className="section-head">
          <div>
            <span className="kicker"><ShoppingBag size={14} /> DIG CHESTS</span>
            <h2 id="shop-chests-title">Pop open your chests.</h2>
          </div>
          <span className="shop-pill">{found} / {chestCap} found today</span>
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
              <div className="shop-chest-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${standard > 0 ? 'btn-lime' : 'btn-outline'}`}
                  disabled={standard === 0}
                  onClick={() => onOpenChest('standard')}
                >
                  {standard > 0 ? <><Sparkles size={15} /> Open chest</> : <><Lock size={14} /> None yet</>}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${standard > 0 ? 'btn-outline' : canBuyStandard ? 'btn-lime' : 'btn-outline'}`}
                  disabled={!canBuyStandard}
                  onClick={() => actions.buyChest('standard')}
                  title={`Buy one Standard Chest for ${standardCost} shards`}
                >
                  Buy <Price price={standardCost} base={CHEST_PRICES.standard} />
                </button>
              </div>
            </div>
          </article>

          <article className={`shop-chest-card is-golden ${golden > 0 ? 'is-ready' : 'is-empty'}`}>
            <div className="shop-chest-art-wrap"><ChestArt tier="golden" /></div>
            <div className="shop-chest-copy">
              <div className="shop-chest-head">
                <h3>Golden Chest</h3>
                <span className="shop-chest-count">×{golden}</span>
              </div>
              <p>Bigger shards, +2 auditions and a 150-shard jackpot.</p>
              <div className="shop-chest-actions">
                <button
                  type="button"
                  className={`btn btn-sm ${golden > 0 ? 'btn-lime' : 'btn-outline'}`}
                  disabled={golden === 0}
                  onClick={() => onOpenChest('golden')}
                >
                  {golden > 0 ? <><Sparkles size={15} /> Open Golden Chest</> : <><Lock size={14} /> None yet</>}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${golden > 0 ? 'btn-outline' : canBuyGolden ? 'btn-lime' : 'btn-outline'}`}
                  disabled={!canBuyGolden}
                  onClick={() => actions.buyChest('golden')}
                  title={`Buy one Golden Chest for ${goldenCost} shards`}
                >
                  Buy <Price price={goldenCost} base={CHEST_PRICES.golden} />
                </button>
              </div>
            </div>
          </article>
        </div>

        <p className="shop-hint">
          <Sparkles size={14} />
          <span>
            New auditions in Dig can drop a chest. Replays cannot. Only {chestCap} chests drop per day,
            so luck comes from finding new sounds, not from non-stop scrolling. Short on chests? Buy one here.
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
              {extraCost < PAID_CRATE_COST ? (
                <span className="shop-tag is-lime">Deal today · was {PAID_CRATE_COST}</span>
              ) : (
                <span className="shop-tag">No audition needed</span>
              )}
            </div>
            <h3>Mystery Crate</h3>
            <p>One random sound from the library, opened and revealed for you.</p>
            <div className="shop-card-foot">
              <Price price={extraCost} base={PAID_CRATE_COST} />
              <button
                type="button"
                className="btn btn-outline btn-sm shop-buy-btn"
                disabled={shards < extraCost}
                onClick={() => onBuyCrate('extra')}
              >
                Open crate
              </button>
            </div>
          </article>

          <article className="shop-card is-featured">
            <div className="shop-card-top">
              <span className="shop-card-icon"><Star size={22} /></span>
              {rareCost < RARE_CRATE_COST ? (
                <span className="shop-tag is-lime">Deal today · was {RARE_CRATE_COST}</span>
              ) : (
                <span className="shop-tag is-gold">Guaranteed Rare+</span>
              )}
            </div>
            <h3>Rare Crate</h3>
            <p>A random sound that is Rare, Epic or Legendary. A sharp find for your pack order.</p>
            <div className="shop-card-foot">
              <Price price={rareCost} base={RARE_CRATE_COST} />
              <button
                type="button"
                className="btn btn-lime btn-sm shop-buy-btn"
                disabled={shards < rareCost}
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
              <span className="shop-tag">{refillsLeft} of {refillMax} refills left today</span>
            </div>
            <h3>Audition Refill</h3>
            <p>Add +{AUDITION_REFILL_AMOUNT} auditions today. Each new sound costs 1 audition. Replays are free.</p>
            <div className="shop-card-foot">
              <Price price={refillCost} base={15} />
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
              <Price price={charmCost} base={40} />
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
          {saleTitles.map((def) => {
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
                      Buy <Price price={def.price} />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <p className="shop-hint">
          <Star size={14} />
          <span>
            The <strong>Club Legend</strong> title is not for sale. Reach Crate Club tier 4 by spending shards in the
            Shop to unlock it.
          </span>
        </p>
      </section>

      <p className="shop-rules">
        <strong>Earn shards:</strong> save new sounds, claim quests, seal pack orders, open chests, spin the daily reel
        and level up.
        <span>·</span>
        <strong>Spend shards:</strong> here in the Shop. Every shard counts toward Crate Club.
      </p>
    </section>
  );
}
