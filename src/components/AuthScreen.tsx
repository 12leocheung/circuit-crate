import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserPlus,
  Zap,
} from 'lucide-react';
import { AuthError, logIn, signUp, validatePassword, validateUsername } from '../lib/auth';
import type { UserProfile } from '../lib/types';
import { playSfx } from '../lib/sfx';
import { Brand } from './Logo';
import { Waveform } from './Waveform';
import { CrateArt } from './CrateArt';

type Mode = 'login' | 'signup';

interface AuthScreenProps {
  onAuthed: (profile: UserProfile, isNew: boolean) => void;
}

const SHOWCARDS = [
  { kind: 'drums', label: 'KICK DRUM', title: 'Deep sub kick', rarity: 'Legendary', time: '0.7s', seed: 'auth-kick', bars: 24 },
  { kind: 'fx', label: 'ARCADE FX', title: 'Laser zap', rarity: 'Rare', time: '0.4s', seed: 'auth-laser', bars: 20 },
  { kind: 'texture', label: 'TEXTURE', title: 'Vinyl crackle', rarity: 'Uncommon', time: '8.2s', seed: 'auth-vinyl', bars: 26 },
];

export function AuthScreen({ onAuthed }: AuthScreenProps) {
  const [mode, setMode] = useState<Mode>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const heading = useMemo(() => (mode === 'login' ? 'Welcome back, digger.' : 'Start your crate.'), [mode]);

  function switchMode(next: Mode) {
    if (busy) return;
    setMode(next);
    setError(null);
    setConfirm('');
    playSfx('click', true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const name = username.trim();
    if (!name) {
      setError('Enter a username first.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    if (mode === 'signup') {
      const nameError = validateUsername(name);
      if (nameError) {
        setError(nameError);
        return;
      }
      const passwordError = validatePassword(password);
      if (passwordError) {
        setError(passwordError);
        return;
      }
      if (password !== confirm) {
        setError('The two passwords do not match.');
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        const profile = await logIn(name, password);
        playSfx('open', true);
        onAuthed(profile, false);
      } else {
        const profile = await signUp(name, password);
        playSfx('reward', true);
        onAuthed(profile, true);
      }
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Something went wrong. Try again.');
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <section className="auth-hero" aria-label="About Circuit Crate">
        <div className="auth-hero-bg" aria-hidden="true" />
        <div className="auth-brand">
          <Brand />
          <span className="auth-for-pill">FOR NOVATION CIRCUIT TRACKS</span>
        </div>

        <div className="auth-hero-copy">
          <span className="kicker"><Sparkles size={14} /> SAMPLE DIGGING, GAMIFIED</span>
          <h1>
            Dig up your next <span className="hl">signature sound.</span>
          </h1>
          <p>
            5.2 million openly licensed sounds. Spend your daily auditions on sealed samples,
            reveal their rarity, keep the best in your crate, and seal pack orders on the way to
            a Circuit Tracks pack that is ready to load.
          </p>
          <div className="auth-stats">
            <div><strong>5.2M+</strong><span>sounds indexed</span></div>
            <div><strong>64</strong><span>slots per pack</span></div>
            <div><strong>48 kHz</strong><span>mono WAV export</span></div>
          </div>
        </div>

        <div className="auth-showcase" aria-hidden="true">
          <div className="auth-showcase-crate">
            <CrateArt />
          </div>
          {SHOWCARDS.map((card, index) => (
            <div key={card.title} className={`show-card show-card-${index + 1}`} data-vibe={card.kind}>
              <div className="show-card-top">
                <span>{card.label}</span>
                <span className="show-card-star">{index === 0 ? <Trophy size={13} /> : <Zap size={13} />}</span>
              </div>
              <Waveform seed={card.seed} bars={card.bars} />
              <div className="show-card-bottom">
                <div>
                  <strong>{card.title}</strong>
                  <span>{card.rarity} · {card.time}</span>
                </div>
                <span className="show-card-play" />
              </div>
            </div>
          ))}
        </div>

        <p className="auth-hero-foot">Freesound · Wikimedia Commons · Jamendo · live through Openverse</p>
      </section>

      <section className="auth-panel" aria-label="Account">
        <div className="auth-card">
          <div className="auth-card-head">
            <span className="local-pill"><Lock size={13} /> LOCAL ACCOUNT</span>
            <h2>{heading}</h2>
            <p>
              {mode === 'login'
                ? 'Pick up your pack, streak and shards where you left them.'
                : 'One username and one password. No email, no waiting.'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Account mode">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'is-active' : ''}
              onClick={() => switchMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              className={mode === 'signup' ? 'is-active' : ''}
              onClick={() => switchMode('signup')}
            >
              New digger
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="auth-username">Username</label>
              <input
                id="auth-username"
                name="username"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={18}
                placeholder="e.g. loop_bandit"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={busy}
                autoFocus
              />
              {mode === 'signup' && <small>3–18 letters, numbers or underscores.</small>}
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-wrap">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  maxLength={128}
                  placeholder={mode === 'login' ? 'Your password' : 'At least 6 characters'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={busy}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {mode === 'signup' && (
              <div className="field">
                <label htmlFor="auth-confirm">Confirm password</label>
                <input
                  id="auth-confirm"
                  name="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  maxLength={128}
                  placeholder="Type it once more"
                  value={confirm}
                  onChange={(event) => setConfirm(event.target.value)}
                  disabled={busy}
                />
              </div>
            )}

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="btn btn-ink auth-submit" disabled={busy}>
              {busy ? (
                <>
                  <LoaderCircle size={18} className="spin" /> {mode === 'login' ? 'Opening your crate…' : 'Building your crate…'}
                </>
              ) : mode === 'login' ? (
                <>
                  Enter the crate <ArrowRight size={18} />
                </>
              ) : (
                <>
                  <UserPlus size={18} /> Create my account
                </>
              )}
            </button>
          </form>

          <div className="auth-note">
            <ShieldCheck size={18} />
            <p>
              <strong>Your account stays in this browser.</strong> It is stored on this device only,
              so there is no password reset and progress does not sync to other devices. Use a
              password you do not reuse.
            </p>
          </div>

          <p className="auth-switch">
            {mode === 'login' ? "New here? " : 'Already have a crate? '}
            <button type="button" onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')} disabled={busy}>
              {mode === 'login' ? 'Create an account' : 'Log in instead'}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}
