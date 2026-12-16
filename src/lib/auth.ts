import type { UserProfile } from './types';
import { createProfile, reviveProfile } from './game';

/**
 * Local-only accounts. Everything stays in this browser's localStorage.
 * Passwords are salted and stretched with PBKDF2 before they are stored, but
 * there is no server: this gate keeps each local profile separate, it is not
 * bank-grade protection.
 */

const ACCOUNTS_KEY = 'circuitcrate.accounts.v1';
const SESSION_KEY = 'circuitcrate.session.v1';
const PROFILE_PREFIX = 'circuitcrate.profile.v1.';
const PBKDF2_ITERATIONS = 150_000;
const USERNAME_RE = /^[a-zA-Z0-9_]{3,18}$/;

export type AuthErrorCode = 'username' | 'password' | 'taken' | 'invalid' | 'storage' | 'unsupported' | 'crypto';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}

interface AccountRecord {
  username: string;
  salt: string;
  hash: string;
  iterations: number;
  createdAt: number;
}

type AccountMap = Record<string, AccountRecord>;

function storageAvailable(): boolean {
  try {
    const key = '__cc_test__';
    window.localStorage.setItem(key, '1');
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

function readAccounts(): AccountMap {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    const data = JSON.parse(raw) as unknown;
    return data && typeof data === 'object' ? (data as AccountMap) : {};
  } catch {
    return {};
  }
}

function writeAccounts(accounts: AccountMap): void {
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    throw new AuthError('storage', 'This browser would not save your account. Check that site data is allowed.');
  }
}

function profileKey(username: string): string {
  return `${PROFILE_PREFIX}${username.toLowerCase()}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function getSubtle(): SubtleCrypto {
  const subtle = window.crypto?.subtle;
  if (!subtle) {
    throw new AuthError('unsupported', 'This browser cannot create a secure local account here. Open the site over HTTPS in a current browser.');
  }
  return subtle;
}

async function deriveHash(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const subtle = getSubtle();
  try {
    const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations, hash: 'SHA-256' }, key, 256);
    return bytesToBase64(new Uint8Array(bits));
  } catch {
    throw new AuthError('crypto', 'Could not secure your password in this browser. Try again.');
  }
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function validateUsername(username: string): string | null {
  const trimmed = username.trim();
  if (!USERNAME_RE.test(trimmed)) return 'Use 3–18 letters, numbers or underscores.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length < 6) return 'Use at least 6 characters.';
  if (password.length > 128) return 'Use 128 characters or fewer.';
  return null;
}

export function loadProfile(username: string): UserProfile | null {
  try {
    const raw = window.localStorage.getItem(profileKey(username));
    if (!raw) return null;
    return reviveProfile(JSON.parse(raw), username);
  } catch {
    return null;
  }
}

export function saveProfileToStorage(profile: UserProfile): boolean {
  try {
    window.localStorage.setItem(profileKey(profile.username), JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export async function signUp(usernameInput: string, password: string): Promise<UserProfile> {
  if (!storageAvailable()) {
    throw new AuthError('storage', 'This browser is blocking local storage. Turn off private browsing or allow site data, then try again.');
  }
  const username = usernameInput.trim();
  const nameError = validateUsername(username);
  if (nameError) throw new AuthError('username', nameError);
  const passError = validatePassword(password);
  if (passError) throw new AuthError('password', passError);

  const accounts = readAccounts();
  const key = username.toLowerCase();
  if (accounts[key]) throw new AuthError('taken', 'That username is already used in this browser. Pick another, or log in.');
  getSubtle();
  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iterations = PBKDF2_ITERATIONS;
  const hash = await deriveHash(password, salt, iterations);
  const record: AccountRecord = {
    username,
    salt: bytesToBase64(salt),
    hash,
    iterations,
    createdAt: Date.now(),
  };
  accounts[key] = record;
  writeAccounts(accounts);

  const profile = createProfile(username);
  if (!saveProfileToStorage(profile)) {
    delete accounts[key];
    writeAccounts(accounts);
    throw new AuthError('storage', 'This browser would not save your profile. Check that site data is allowed.');
  }
  try {
    window.localStorage.setItem(SESSION_KEY, key);
  } catch {
    // The account still exists; the user can log in again.
  }
  return profile;
}

export async function logIn(usernameInput: string, password: string): Promise<UserProfile> {
  if (!storageAvailable()) {
    throw new AuthError('storage', 'This browser is blocking local storage. Turn off private browsing or allow site data, then try again.');
  }
  const key = usernameInput.trim().toLowerCase();
  const accounts = readAccounts();
  const record = accounts[key];
  if (!record) throw new AuthError('invalid', 'That username and password do not match.');
  getSubtle();
  let hash: string;
  try {
    hash = await deriveHash(password, base64ToBytes(record.salt), record.iterations || PBKDF2_ITERATIONS);
  } catch {
    throw new AuthError('crypto', 'Could not check your password in this browser. Try again.');
  }
  if (!safeEqual(hash, record.hash)) throw new AuthError('invalid', 'That username and password do not match.');

  let profile = loadProfile(record.username);
  if (!profile) {
    profile = createProfile(record.username);
    saveProfileToStorage(profile);
  }
  try {
    window.localStorage.setItem(SESSION_KEY, key);
  } catch {
    // Session persistence is optional.
  }
  return profile;
}

export function logOut(): void {
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore: the app state is cleared in memory on unmount anyway.
  }
}

export function restoreSession(): { username: string; profile: UserProfile } | null {
  if (!storageAvailable()) return null;
  try {
    const key = window.localStorage.getItem(SESSION_KEY);
    if (!key) return null;
    const accounts = readAccounts();
    const record = accounts[key];
    if (!record) return null;
    let profile = loadProfile(record.username);
    if (!profile) {
      profile = createProfile(record.username);
      saveProfileToStorage(profile);
    }
    return { username: record.username, profile };
  } catch {
    return null;
  }
}
