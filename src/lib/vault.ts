/**
 * Private project vault.
 *
 * The site is static, so private material is never published in readable form. `npm run private:seal`
 * encrypts it on the owner's computer (AES-256-GCM, one random content key per seal) and writes only the
 * ciphertext to `public/private/`. Each person the owner lets in gets a username and password; the content
 * key is wrapped once per person with a key derived from that password (PBKDF2-SHA-256, 600 000 rounds).
 * The browser unwraps it after sign-in and decrypts in memory. Nothing readable is committed.
 *
 * Shared by the browser and the Node sealing script (Node runs this file directly), so it uses only
 * Web Crypto and must stay free of imports and non-erasable TypeScript syntax.
 */

export const VAULT_PATH = '/private/vault.json';
export const VAULT_VERSION = 1;
export const DEFAULT_ITERATIONS = 600_000;

export type Box = { iv: string; ct: string };
export type VaultUser = { s: string; iv: string; k: string };
export type Vault = {
  v: number;
  iterations: number;
  /** Public salt mixed into the username lookup id. */
  salt: string;
  /** Projects that have private material. Only the slugs; their content is in `data`. */
  slugs: string[];
  users: Record<string, VaultUser>;
  /** Null in the committed placeholder, before anything is sealed. */
  data: Box | null;
};

export type PrivateImage = { file: string; type: string; alt: { en: string; fa: string } };
export type PrivateText = { facts?: [string, string][]; paragraphs?: string[] };
export type PrivateProject = { en?: PrivateText; fa?: PrivateText; images?: PrivateImage[] };
export type VaultPayload = { sealedAt: string; projects: Record<string, PrivateProject> };

const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

export function toB64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
const random = (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n));

/** Usernames are matched without case or surrounding spaces. */
export const normalizeUser = (u: string) => u.trim().toLowerCase();

export async function userId(username: string, salt: string): Promise<string> {
  const h = new Uint8Array(await subtle().digest('SHA-256', enc.encode(`${salt}\u0000${normalizeUser(username)}`)));
  return toB64(h.subarray(0, 18)).replace(/\+/g, '-').replace(/\//g, '_');
}

async function passwordKey(username: string, password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  // The username is part of the secret too, so two people with the same password get different keys.
  const base = await subtle().importKey('raw', enc.encode(`${normalizeUser(username)}\u0000${password}`), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

const contentKey = (raw: Uint8Array<ArrayBuffer>) => subtle().importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function encrypt(key: CryptoKey, plain: Uint8Array<ArrayBuffer>): Promise<{ iv: Uint8Array<ArrayBuffer>; ct: Uint8Array<ArrayBuffer> }> {
  const iv = random(12);
  return { iv, ct: new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv }, key, plain)) };
}

/** Opens the vault for one person. Returns the raw content key, or null when the username or password is wrong. */
export async function unlock(vault: Vault, username: string, password: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const entry = vault.users[await userId(username, vault.salt)];
  // An unknown username still pays for the key derivation, so timing does not tell which names exist.
  const salt = entry ? fromB64(entry.s) : random(16);
  const kek = await passwordKey(username, password, salt, vault.iterations);
  if (!entry) return null;
  try {
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(entry.iv) }, kek, fromB64(entry.k)));
  } catch {
    return null;
  }
}

export async function readPayload(vault: Vault, raw: Uint8Array<ArrayBuffer>): Promise<VaultPayload> {
  if (!vault.data) throw new Error('empty vault');
  const key = await contentKey(raw);
  const plain = await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(vault.data.iv) }, key, fromB64(vault.data.ct));
  return JSON.parse(dec.decode(plain)) as VaultPayload;
}

/** Decrypts one sealed file (12-byte IV, then ciphertext). */
export async function openFile(raw: Uint8Array<ArrayBuffer>, sealed: ArrayBuffer): Promise<Uint8Array<ArrayBuffer>> {
  const key = await contentKey(raw);
  const bytes = new Uint8Array(sealed);
  return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12)));
}

export type SealInput = {
  projects: Record<string, PrivateProject>;
  /** Plain file bytes by the name each PrivateImage.file gives (before sealing). */
  files: Record<string, Uint8Array<ArrayBuffer>>;
  users: { username: string; password: string }[];
  iterations?: number;
};

/** Seals everything with a fresh content key. Image `file` names are replaced by the sealed files' names. */
export async function seal(input: SealInput): Promise<{ vault: Vault; files: Record<string, Uint8Array<ArrayBuffer>> }> {
  const iterations = input.iterations ?? DEFAULT_ITERATIONS;
  const raw = random(32);
  const key = await contentKey(raw);
  const out: Record<string, Uint8Array<ArrayBuffer>> = {};
  const projects: Record<string, PrivateProject> = {};
  for (const [slug, p] of Object.entries(input.projects)) {
    const images: PrivateImage[] = [];
    for (const img of p.images ?? []) {
      const plain = input.files[img.file];
      if (!plain) throw new Error(`missing file ${img.file}`);
      const { iv, ct } = await encrypt(key, plain);
      const name = `a/${Array.from(random(12), (b) => b.toString(16).padStart(2, '0')).join('')}.bin`;
      const sealed = new Uint8Array(iv.length + ct.length);
      sealed.set(iv);
      sealed.set(ct, iv.length);
      out[name] = sealed;
      images.push({ ...img, file: name });
    }
    projects[slug] = { ...p, images };
  }
  const payload: VaultPayload = { sealedAt: new Date().toISOString(), projects };
  const data = await encrypt(key, enc.encode(JSON.stringify(payload)));
  const salt = toB64(random(16));
  const users: Record<string, VaultUser> = {};
  for (const u of input.users) {
    const s = random(16);
    const wrapped = await encrypt(await passwordKey(u.username, u.password, s, iterations), raw);
    users[await userId(u.username, salt)] = { s: toB64(s), iv: toB64(wrapped.iv), k: toB64(wrapped.ct) };
  }
  const vault: Vault = {
    v: VAULT_VERSION,
    iterations,
    salt,
    slugs: Object.keys(projects).sort(),
    users,
    data: { iv: toB64(data.iv), ct: toB64(data.ct) },
  };
  return { vault, files: out };
}
