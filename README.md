# Circuit Crate

**Dig. Play. Collect.** A gamified sound-digging library and pack builder for the Novation Circuit Tracks.

**Live site:** https://12leocheung.github.io/circuit-crate/

Search millions of openly licensed sounds, spend your daily auditions carefully, keep the best in a 64-slot crate, pop open chests, spend shards in the Shop, climb the Crate Club, seal pack orders, and export a ready-to-load Circuit Tracks pack as 48 kHz, 16-bit mono WAV files.

---

## What it does

- **Local username and password login.** Create an account in the browser, log out, and pick up your pack later. Accounts use PBKDF2-SHA256 (150,000 iterations) and stay in this browser's `localStorage`. There is no server, no email, no password reset and no cross-device sync. Use a password you do not reuse.
- **A huge live library.** Search audio through the [Openverse API](https://api.openverse.org/v1/audio/) (no API key needed). It indexes about **5.26 million** audio files; the default Freesound filter covers about 592k samples. Switch between Freesound, Wikimedia Commons, Jamendo and all three. Filter by length and by commercial-use + remix licences.
- **Auditions: limited listening with a reveal.** Each new Freesound or Wikimedia sound costs **1 audition** to preview; replaying a sound you already heard is free. You get **20 auditions a day plus 1 per level** (up to +15). Rarity is hidden ("Sealed") on new cards until you audition them, so every listen is a small reveal. Jamendo stays free to stream because it cannot be saved. Trade **15 shards for +5 auditions** in Dig or the Shop, up to **2 refills a day** (**3** with Crate Club tier 4). Mystery Crate finds arrive already revealed.
- **Dig chests with a slot-machine reveal.** Each new audition has a **10% base chance** to drop a chest; each dry audition adds 3% and the 14th is guaranteed. Only new sounds can drop chests, never replays, and at most **3 chests drop per day**. Dig shows the live chest chance and how many new sounds are left before a guaranteed drop. Keep a chest for later or open it straight away: a three-reel slot machine spins and pays out when three symbols line up. Standard Chests pay shards, XP or +1 audition, with an 8% jackpot. Golden Chests are bigger and appear on 12% of drops (or always with a Golden Charm). Chests also sit on the Shop shelf: **20 shards** for a Standard Chest or **70** for a Golden Chest.
- **The Shard Shop.** Shards are the game's credits. The Shop has a **Daily Deal** (one item at a lower price until midnight), a **Daily Lucky Spin** (one free three-reel spin per day for shards, XP, +1 audition or a whole chest), and the **Crate Club**: every shard you spend counts toward four tiers (60 / 160 / 360 / 750) that pay chests, extra daily chest drops, more refills and the exclusive **Club Legend** title. Regular prices: **Mystery Crate** (25 shards, random revealed sound), **Rare Crate** (85 shards, guaranteed Rare, Epic or Legendary sound), **Standard Chest** (20 shards), **Golden Chest** (70 shards), **Audition Refill** (15 shards, +5 auditions), a **Golden Charm** (40 shards, makes your next dig chest Golden), and three wearable **profile titles** (120 / 240 / 400 shards).
- **Limits that keep shards worth earning.** You cannot scroll and play forever for credits: save rewards pay **once per sound** (removing and re-adding a sound works but pays nothing), chests only drop from new auditions and are capped at 3 a day (4 at Crate Club tier 3), paid audition refills are capped at 2 a day (3 at tier 4), the Lucky Spin is free once a day, streak rewards pay once per streak run, and nothing costs real money. A bought chest costs more shards on average than it pays back, so the Shop is a sink, not a farm.
- **Listen and download.** Stream previews in a persistent player bar. Supported sources (Freesound, Wikimedia Commons) convert to Circuit-ready WAV in the browser, one at a time or as a ZIP pack. You must audition a sound before you can save it to the crate.
- **A real pack builder.** 64 slots, 196.6 seconds total, 98.3 seconds per sample. Tracks slots used, sample time used, and WAV target format. Rename the pack, remove sounds, export `*.zip` with `pack-info.txt` and `attribution.txt`.
- **Pack orders: the win goals.** Five tiers on the way to a full pack (8 → 18 → 32 → 48 → 64 slots), each asking for more sound types and Rare-or-better finds. Check progress in Dig or Crate; when the checklist is complete, seal the order for XP and shards. Sealing all five makes you a Circuit Legend.
- **The game layer.** XP, levels and seven digger titles, shards, a daily streak with rewards at day 3, 7 and 14, three daily quests plus a sweep bonus, a free daily Mystery Crate, the Shard Shop with a Daily Deal, Lucky Spin and Crate Club, dig chests, 17 badges, UI sound effects, confetti, chest-drop, slot-machine, Lucky Spin, reveal and level-up celebrations, and a "rare find" rarity style.

## Circuit Tracks format

Limits follow [Novation's Circuit Tracks Components guide](https://support.novationmusic.com/hc/en-gb/articles/360020976619-Circuit-Tracks-Components-guide):

| Limit | Value |
| --- | --- |
| Samples per pack | 64 |
| Total sample time per pack | 196.6 s |
| Max time per sample | 98.3 s |
| Target audio format | 48 kHz, 16-bit, mono PCM WAV |

How conversion works, all on the device:

1. Fetch the public preview stream of the sound (Freesound preview CDN, Wikimedia upload, etc.).
2. Decode it with the Web Audio API and mix down to mono.
3. Resample to 48 kHz, trim leading/trailing silence, cap at 98.3 s with a short fade-out if needed.
4. Encode 16-bit PCM WAV and download it, or pack the crate into a ZIP.

Exports were checked against real Freesound and Wikimedia sounds: both produced valid `RIFF/WAVE` PCM files with 1 channel, 48,000 Hz and 16-bit samples.

**Source limits**

- **Freesound** and **Wikimedia Commons** previews can be saved to the crate and converted to WAV.
- **Jamendo** is music streaming only. Its audio URLs normally lack CORS headers, so the crate cannot fetch and convert them. Jamendo cards show **Open audio** and a source/licence link instead.
- WAVs are made from public preview streams (often MP3 or Ogg), not lossless originals. They are clean and usable, but not bit-for-bit copies of the upload.
- Openverse returns up to the **top 240 matches** per query (12 pages of 20). "Dig deeper" loads the next 20.

## Reward design: research and choices

The game layer is based on established reward and motivation research, adapted so it stays gentle and useful instead of becoming a chore.

| What the research says | What Circuit Crate does |
| --- | --- |
| **Scarcity and meaningful choices make a game fun; unlimited free actions remove tension.** (Design choice, supported by the research below.) | Auditions are the scarce resource: 20 a day plus 1 per level, with at most two paid refills a day. Every new sound costs one, rarity stays sealed until you listen, and you must audition before you can save. Chests can only drop from new auditions (max 3 a day) and a sound pays its save reward once, so cruising through replays or remove-and-re-add loops cannot farm shards. You choose which sealed sounds deserve your ears. |
| **Player-centred reward schedules** beat one-size-fits-all ones. Nagle et al. (2014) found that reward scheduling affects enjoyment and performance, and that matching the schedule to player preference matters. | Every useful action pays out immediately, but amounts vary: rarer-style finds give more XP and shards (Common 5 up to Legendary 30). Rarity is a deterministic hash of the sound ID and is **cosmetic — it does not judge audio quality**. Players choose their own pace: dig, audition, save, download or claim quests. |
| **Random rewards need clear presentation and perceived fairness.** Yin & Xiao (CHI 2022) studied random reward mechanisms and found that presentation (visual, audio, ritual) shapes expectations, and that low-cost or low-value rewards can feel disappointing if oversold. | The Mystery Crate has a short shake-then-reveal ritual, a colour-coded card, and auto-plays the sound straight after the reveal so the reward is useful right away. Dig chests get a full drop moment and a three-reel slot-machine spin with ticks, reel stops, a matching-symbol win and confetti. A free crate is given every day; everything else costs only earned shards, never real money. All odds are fixed and stated below. |
| **Engagement rewards can help or feel like "daily pests".** Frommel & Mandryk (CHI PLAY 2022) describe how daily quests and login rewards can motivate players, but also feel like dark patterns or pressure when designed harshly. | Three short quests a day, each completable in a few minutes of normal digging. No countdown timers, no paid currency, no "punishment" that removes XP, shards or sounds. Missing a day only resets the streak counter; the best streak is kept. The sweep bonus is extra, not required. |
| **Daily bonuses work best as a small ritual with an opt-in bonus.** Grosso (Game Developer, 2016) recommends a free daily reward, a streak, an element of randomness and a mini-game feel. | The free daily Mystery Crate and the free daily Lucky Spin are the "welcome back" gifts. The streak is visible in the top bar and on Quests, with rewards at day 3, 7 and 14. The Shard Shop gives shards a clear purpose, with a rotating Daily Deal and a Crate Club ladder to climb. |
| **Good quests have clear objectives, quantity and variety, with visible progress.** Roblox's quest-design guidance stresses clear goals, varied tasks and readable progression. | Each quest states the task and target ("Audition 5 new sounds", "Download 1 sample…"), shows a progress bar, and has one **Claim loot** button. Quests rotate daily across auditioning, listening, collecting, downloading and crate-opening. Pack orders give the mid- and long-term win condition with a visible checklist, and badges track milestones (10, 25, 64 saves, 5 WAVs, 10/50/150 discoveries, and more). |
| **"Juice" makes actions feel good.** | Animated waveform play buttons, a live player bar with scrubber, instant toasts for XP/shards/badges/quests, confetti on rare reveals, chest wins and level-ups, a bouncing chest drop moment, the spinning slot-machine chest reveal, a full-screen level-up moment, optional synth sound effects, and meters that fill as the pack comes together. |

**Mystery Crate rarity odds:** Common 50%, Uncommon 28%, Rare 14%, Epic 6%, Legendary 2%. These labels are collectible style only. The crate picks a real Freesound sound for a rotating theme; the free daily crate is deterministic per user per day, and extra crates are random. The **Rare Crate** (85 shards) only picks from the Rare, Epic and Legendary group (22% of sounds).

**Daily Deal:** one of six items is discounted each local day, and the deal rotates at midnight:

| Deal item | Deal price | Regular price |
| --- | --- | --- |
| Mystery Crate | 18 | 25 |
| Rare Crate | 64 | 85 |
| Audition Refill | 10 | 15 |
| Golden Charm | 28 | 40 |
| Standard Chest | 13 | 20 |
| Golden Chest | 48 | 70 |

**Lucky Spin odds:** one free spin per local day. All three reels land on the prize you win.

| Prize | Chance |
| --- | --- |
| +5 shards | 20 / 91 (22%) |
| +10 shards | 16 / 91 (18%) |
| +20 shards | 8 / 91 (9%) |
| +15 XP | 16 / 91 (18%) |
| +1 audition today | 14 / 91 (15%) |
| Standard Chest | 10 / 91 (11%) |
| Golden Chest | 4 / 91 (4%) |
| **Jackpot: +50 shards** | 3 / 91 (3%) |

**Crate Club tiers:** every shard spent in the Shop counts toward the club. Tiers never reset.

| Tier | Spent | Reward |
| --- | --- | --- |
| 1 Regular | 60 | 1 Standard Chest |
| 2 Insider | 160 | 1 Golden Chest |
| 3 Patron | 360 | +1 chest drop a day (cap 4) |
| 4 Club Legend | 750 | Club Legend title + `+1` refill a day (cap 3) |

**Streak rewards:** day 3 pays +20 shards, day 7 pays a Golden Chest and day 14 pays +60 shards. Each pays once per streak run.

**Dig chest odds:** Each new audition rolls for a chest while fewer than 3 have dropped today (4 at Crate Club tier 3). Base chance is 10% + 3% for each dry audition since the last chest (capped at 60%); a dry streak is guaranteed to end by the 14th audition. Replays never roll. A drop is Golden with 12% chance, or always while a Golden Charm is active (the charm is then used up). You can also buy a Standard Chest for 20 shards or a Golden Chest for 70 shards in the Shop.

| Chest | Reward | Chance |
| --- | --- | --- |
| Standard | 8 shards | 30% |
| Standard | 15 shards | 18% |
| Standard | 25 shards | 8% |
| Standard | 15 XP | 20% |
| Standard | +1 audition today | 16% |
| Standard | **Jackpot: 60 shards** | 8% |
| Golden | 30 shards | 28% |
| Golden | 55 shards | 22% |
| Golden | 90 shards | 8% |
| Golden | 35 XP | 18% |
| Golden | +2 auditions today | 14% |
| Golden | **Jackpot: 150 shards** | 10% |

**Reward values**

- Audition a new sound (costs 1 audition): **+5 XP**; may drop a dig chest
- Save a new sound (after auditioning): **+12 XP** + rarity shards (5 / 8 / 12 / 18 / 30) + rarity XP (0 / 3 / 6 / 10 / 15). **First save only** — later saves of the same sound pay nothing
- Seal a pack order: **70 / 110 / 160 / 230 / 350 XP** and **45 / 65 / 90 / 130 / 200 shards** for tiers 1–5
- Shop — Audition Refill: **15 shards for +5 auditions today** (max **2 refills per day**, so +10 auditions; **3** refills at Crate Club tier 4)
- Shop — Mystery Crate: **25 shards**, one random sound, already revealed
- Shop — Rare Crate: **85 shards**, one random Rare-or-better sound, already revealed
- Shop — Standard Chest: **20 shards**, adds one Standard Chest to open
- Shop — Golden Chest: **70 shards**, adds one Golden Chest to open
- Shop — Golden Charm: **40 shards**, your next dig chest becomes Golden (one at a time, lasts until used)
- Shop — Titles: Lucky Digger **120**, Crate Mogul **240**, Neon Legend **400** shards (wear one on your profile)
- Shop — Daily Deal: one item at the deal price above, until local midnight
- Shop — Lucky Spin: **free once per day**, prizes in the spin table above
- Crate Club: one-time tier rewards at 60 / 160 / 360 / 750 shards spent, plus the **Club Legend** title at tier 4
- Streak milestones: **+20 shards** at day 3, **1 Golden Chest** at day 7, **+60 shards** at day 14 (once per streak run)
- Open a Mystery Crate: **+12 XP**; free crate daily
- Open a dig chest: rewards from the chest table above; **max 3 drops per day** (4 at Crate Club tier 3), new auditions only
- Download a WAV: **+8 XP**
- Export a pack: **+5 XP**, plus **+20 XP and +15 shards** for the first export of the day
- Level up: **+20 shards** and **+1 daily audition** (up to +15 at level 16); XP needed for the next level is 80, then +40 per level
- Daily quest claims: XP and shards as shown on each quest; sweep bonus **+15 XP, +20 shards**
- Badges: XP and shards as shown on each of the **17** badges

Level titles unlock at levels 1, 3, 5, 7, 10, 14 and 20, from Bedroom Digger to Circuit Legend. Shop titles are extra cosmetic flair you buy and wear.

**Accessibility and comfort:** every animation respects `prefers-reduced-motion`; UI sounds have a toggle in the top bar and on Profile; modals close with Escape, trap focus, and return focus; controls have visible focus rings and text labels.

## Accounts and privacy

- Accounts and progress are stored only in the browser under keys `circuitcrate.accounts.v1`, `circuitcrate.session.v1` and `circuitcrate.profile.v1.<username>`, plus a small search cache in `sessionStorage`.
- Passwords are salted and hashed with PBKDF2-SHA256 via Web Crypto. This is a local profile gate, not server-grade account security. Clearing site data deletes the account.
- Nothing is uploaded to a server by this site. Search requests go directly from the browser to `api.openverse.org`; previews and WAV conversions go directly to the sound source CDNs.
- Sound data and licences come from the original creators. Always keep `attribution.txt` with your pack and check each licence before releasing music.

## Run locally

```bash
npm install
npm run dev       # Vite dev server with HMR
npm run build     # TypeScript check + production build into docs/
npm run preview   # Serve the built docs/ folder locally
```

The production build is written to `docs/`, which is what GitHub Pages serves.

## Deploy on GitHub Pages

The repository deploys with GitHub Actions Pages using [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). Every push to `main` runs `npm ci` and `npm run build`, then publishes the built `docs/` folder as the Pages site.

- `vite.config.ts` sets `base: './'` so assets work under the `/circuit-crate/` project path.
- `public/.nojekyll` is copied into `docs/` so folders and files are served as-is.
- All fonts and assets are bundled locally at build time; no external font or script CDNs are required at runtime.
- `docs/` is generated output and is ignored by git. Make changes in `src/`, `public/` and `index.html`, then push to `main` to redeploy.
- To host somewhere else, run `npm run build` and upload the contents of `docs/` to any static host.

## Project structure

```
src/
  lib/
    api.ts          Openverse search URL + normalisation, crate picker (daily, extra, rare)
    auth.ts         Local PBKDF2 accounts, session restore
    game.ts         Pure game rules: quests, badges, rewards, limits, chests, shop, daily deal, Lucky Spin, Crate Club, pack naming
    util.ts         Hashing, rarity/vibe helpers, formatting, levels
    wav.ts          Preview fetch → 48 kHz mono 16-bit WAV
    exportPack.ts   ZIP builder, progress, pack-info.txt, attribution.txt
    sfx.ts          Tiny Web Audio synth for UI sounds
  hooks/            useGame, useSoundSearch, useAudioPlayer
  components/       Auth, Dig, Crate, Shop, Quests, Profile, player, cards, modals (crate reveal, chest drop, slot machine, Lucky Spin)
  App.tsx           Auth gate, app shell, playback/download/crate/chest orchestration
  styles.css        Core design tokens, shell and Dig view
  styles-views.css  Crate, Quests, Profile, modals, toasts, responsive rules
  game.css          Pack orders, auditions HUD, sealed cards, compact Dig header
  shop.css          Shop, daily deal, Lucky Spin, Crate Club, chest drop, slot machine and chest styles
public/             Favicon and .nojekyll
.github/workflows/  GitHub Pages deploy workflow
docs/               Built site (generated; git-ignored)
```

## Known limits

- Search talks to a free public API. If Openverse is slow or rate-limits (HTTP 429), the app shows a retry message; it does not fall back to fake sounds.
- Search shows the top matches Openverse returns, not every one of the millions of indexed files for every query.
- Audio decoding depends on the browser. Modern Chrome, Edge, Firefox and Safari handle the common preview formats; very unusual formats can fail and show an error toast with a link to the source.
- Jamendo tracks cannot be added to the crate or converted to WAV (streaming-only, see above).
- A full 64-slot export can take a minute or two because every sound is fetched, decoded and re-encoded on the device. Failed files are listed and skipped; the rest of the pack still exports.
- Circuit Crate is an independent project. Novation and Circuit Tracks are trademarks of Focusrite Audio Engineering Ltd. This project is not affiliated with or endorsed by Novation.
- Daily limits (auditions, chest drops, shop refills, the Lucky Spin and the Daily Deal) reset at local midnight using the browser's clock. Like all progress, chests and shop items live in this browser's local storage.

## Credits

- Sound search and metadata: [Openverse](https://openverse.org) audio API, aggregating Freesound, Wikimedia Commons and Jamendo. Each sound remains under its own licence.
- Novation format details: [Circuit Tracks Components guide](https://support.novationmusic.com/hc/en-gb/articles/360020976619-Circuit-Tracks-Components-guide).
- Fonts via [Fontsource](https://fontsource.org): Bricolage Grotesque Variable, DM Sans Variable and IBM Plex Mono (SIL Open Font License 1.1).
- Libraries: React 19, Vite, TypeScript, lucide-react, JSZip.

## Research links

1. Nagle, A., Wolf, P., Riener, R., Novak, D. (2014). *The Use of Player-centered Positive Reinforcement to Schedule In-game Rewards Increases Enjoyment and Performance in a Serious Game.* International Journal of Serious Games 1(4). https://doi.org/10.17083/ijsg.v1i4.47
2. Yin, M., Xiao, R. (2022). *The Reward for Luck: Understanding the Effect of Random Reward Mechanisms in Video Games on Player Experience.* CHI '22. https://doi.org/10.1145/3491102.3517642
3. Frommel, J., Mandryk, R. L. (2022). *Daily Quests or Daily Pests? The Benefits and Pitfalls of Engagement Rewards in Games.* Proc. ACM Human-Computer Interaction 6 (CHI PLAY). https://doi.org/10.1145/3549489
4. Grosso, W. (2016). *The Science & Craft of Designing Daily Rewards — and Why FTP Games Need Them.* Game Developer. https://www.gamedeveloper.com/business/the-science-craft-of-designing-daily-rewards-and-why-ftp-games-need-them5. Roblox Creator Hub. *Introduction to quest design.* https://create.roblox.com/docs/production/game-design/introduction-to-quest-design
6. Novation. *Circuit Tracks Components guide.* https://support.novationmusic.com/hc/en-gb/articles/360020976619-Circuit-Tracks-Components-guide
