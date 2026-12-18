/**
 * Private access: a username and password, given out by the owner, that opens the private material
 * sealed into /private/vault.json (see src/lib/vault.ts and docs/PRIVATE-ACCESS.md).
 *
 * Nothing private is in the built pages. The vault is fetched only when a page needs it, the material is
 * decrypted in memory, and the unlocked key lives in sessionStorage until the tab is closed or the reader
 * signs out.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useI18n } from '../lib/i18n';
import { VAULT_PATH, fromB64, openFile, readPayload, toB64, unlock, type PrivateProject, type Vault, type VaultPayload } from '../lib/vault';
import { pick, type L } from './content';
import { I } from './icons';
import { GlassLayer } from './GlassLayer';

const words = {
  title: { en: 'Private access', fa: 'دسترسی خصوصی' },
  intro: {
    en: 'For people I have given a username and password. It opens the full client projects.',
    fa: 'برای کسانی که نام کاربری و رمز از من گرفته‌اند. با آن جزئیات کامل پروژه‌های کارفرمایی باز می‌شود.',
  },
  user: { en: 'Username', fa: 'نام کاربری' },
  pass: { en: 'Password', fa: 'رمز عبور' },
  go: { en: 'Sign in', fa: 'ورود' },
  busy: { en: 'Checking…', fa: 'در حال بررسی…' },
  wrong: { en: 'The username or password is not right.', fa: 'نام کاربری یا رمز درست نیست.' },
  broken: { en: 'Private access is not available right now. Try again later.', fa: 'دسترسی خصوصی الان در دسترس نیست. کمی بعد دوباره امتحان کنید.' },
  close: { en: 'Close', fa: 'بستن' },
  open: { en: 'Sign in to see the full project', fa: 'برای دیدن کامل پروژه وارد شوید' },
  lockedNote: {
    en: 'Client, site, team and drawings are shown only to people I have given access to.',
    fa: 'نام کارفرما، محل، تیم و نقشه‌ها فقط به کسانی نشان داده می‌شود که به آن‌ها دسترسی داده‌ام.',
  },
  signedIn: { en: 'Signed in as', fa: 'واردشده با' },
  signOut: { en: 'Sign out', fa: 'خروج' },
  heading: { en: 'Private details', fa: 'جزئیات خصوصی' },
  nothing: { en: 'There is no private material for this project yet.', fa: 'هنوز جزئیات خصوصی‌ای برای این پروژه اضافه نشده است.' },
  loading: { en: 'Opening…', fa: 'در حال باز کردن…' },
} satisfies Record<string, L>;

const OPEN_EVENT = 'lg:private';
const SESSION = 'archvanta:private:v1';

export const openPrivateSignIn = () => window.dispatchEvent(new Event(OPEN_EVENT));

/* ---------- store ---------- */

type State =
  | { status: 'idle' | 'loading' | 'none' }
  | { status: 'locked'; vault: Vault }
  | { status: 'open'; vault: Vault; payload: VaultPayload; key: Uint8Array<ArrayBuffer>; user: string };

let state: State = { status: 'idle' };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const serverState: State = { status: 'idle' };

async function load() {
  if (state.status !== 'idle') return;
  set({ status: 'loading' });
  let vault: Vault;
  try {
    const res = await fetch(VAULT_PATH, { cache: 'no-cache' });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('json')) throw new Error(String(res.status));
    vault = (await res.json()) as Vault;
    // The committed placeholder vault has no people and no projects: nothing to offer.
    if (vault.v !== 1 || !vault.slugs?.length || !Object.keys(vault.users ?? {}).length || !vault.data) throw new Error('empty');
  } catch {
    set({ status: 'none' });
    return;
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION) ?? 'null') as { salt: string; key: string; user: string } | null;
    if (saved && saved.salt === vault.salt) {
      const key = fromB64(saved.key);
      set({ status: 'open', vault, key, user: saved.user, payload: await readPayload(vault, key) });
      return;
    }
  } catch {
    sessionStorage.removeItem(SESSION);
  }
  set({ status: 'locked', vault });
}

export const loadPrivate = () => void load();

/** `lazy`: read the state without fetching the vault (the menu fetches it when it opens). */
export function usePrivate(lazy = false): State {
  const s = useSyncExternalStore(subscribe, () => state, () => serverState);
  useEffect(() => {
    if (!lazy) void load();
  }, [lazy]);
  return s;
}

async function signIn(username: string, password: string): Promise<'ok' | 'wrong' | 'broken'> {
  await load();
  const s = state;
  if (s.status === 'open') return 'ok';
  if (s.status !== 'locked') return 'broken';
  const key = await unlock(s.vault, username, password);
  if (!key) return 'wrong';
  try {
    const payload = await readPayload(s.vault, key);
    const user = username.trim();
    sessionStorage.setItem(SESSION, JSON.stringify({ salt: s.vault.salt, key: toB64(key), user }));
    set({ status: 'open', vault: s.vault, payload, key, user });
    return 'ok';
  } catch {
    return 'broken';
  }
}

const urls = new Map<string, Promise<string>>();
function signOut() {
  sessionStorage.removeItem(SESSION);
  for (const p of urls.values()) void p.then((u) => URL.revokeObjectURL(u));
  urls.clear();
  if (state.status === 'open') set({ status: 'locked', vault: state.vault });
}

function imageUrl(key: Uint8Array<ArrayBuffer>, file: string, type: string): Promise<string> {
  let p = urls.get(file);
  if (!p) {
    p = fetch(`/private/${file}`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((buf) => openFile(key, buf))
      .then((bytes) => URL.createObjectURL(new Blob([bytes], { type })));
    urls.set(file, p);
    p.catch(() => urls.delete(file));
  }
  return p;
}

/* ---------- sign-in sheet ---------- */

export function PrivateSignIn() {
  const { locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<'wrong' | 'broken' | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const userField = useRef<HTMLInputElement>(null);
  const passField = useRef<HTMLInputElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const s = useSyncExternalStore(subscribe, () => state, () => serverState);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open && !d.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setError(null);
      void load();
      d.showModal();
      requestAnimationFrame(() => userField.current?.focus());
    }
    if (!open && d.open) {
      d.close();
      returnTo.current?.focus();
    }
  }, [open]);

  return (
    <dialog ref={dialog} className="lg-search lg-private" aria-labelledby="lg-private-title" onClose={() => setOpen(false)}>
      <div className="lg-search-sheet lg-private-sheet">
        <div className="lg-search-top">
          <h2 id="lg-private-title">
            <span className="lg-private-badge" aria-hidden="true"><I name="lock" size={18} /></span>
            {pick(words.title, locale)}
          </h2>
          <button type="button" className="sx-icon-btn" onClick={() => setOpen(false)} aria-label={pick(words.close, locale)}>
            <I name="close" />
          </button>
        </div>
        {s.status === 'open' ? (
          <div className="lg-private-in">
            <p>
              {pick(words.signedIn, locale)} <b dir="auto">{s.user}</b>
            </p>
            <button type="button" className="sx-btn" onClick={() => { signOut(); setOpen(false); }}>
              <GlassLayer />
              {pick(words.signOut, locale)}
            </button>
          </div>
        ) : (
          <form
            className="lg-private-form"
            onSubmit={async (e) => {
              e.preventDefault();
              const u = userField.current?.value ?? '';
              const p = passField.current?.value ?? '';
              if (!u.trim() || !p) return;
              setBusy(true);
              setError(null);
              const result = await signIn(u, p);
              setBusy(false);
              if (result === 'ok') {
                if (passField.current) passField.current.value = '';
                setOpen(false);
              } else {
                setError(result);
                passField.current?.select();
              }
            }}
          >
            <p className="lg-private-intro">{pick(words.intro, locale)}</p>
            <label className="lg-search-field lg-private-field">
              <I name="user" />
              <span className="sx-visually-hidden">{pick(words.user, locale)}</span>
              <input ref={userField} name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={pick(words.user, locale)} required dir="ltr" />
            </label>
            <label className="lg-search-field lg-private-field">
              <I name="lock" />
              <span className="sx-visually-hidden">{pick(words.pass, locale)}</span>
              <input ref={passField} name="password" type="password" autoComplete="current-password" placeholder={pick(words.pass, locale)} required dir="ltr" />
            </label>
            <p className="lg-private-error" role="alert" aria-live="assertive">
              {error ? pick(error === 'wrong' ? words.wrong : words.broken, locale) : ''}
            </p>
            <button type="submit" className="sx-btn sx-btn--solid lg-private-go" disabled={busy} aria-busy={busy}>
              {pick(busy ? words.busy : words.go, locale)}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}

/* ---------- on a project page ---------- */

function PrivateImageFig({ k, img, label, index }: { k: Uint8Array<ArrayBuffer>; img: NonNullable<PrivateProject['images']>[number]; label: string; index: number }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    imageUrl(k, img.file, img.type).then((u) => live && setSrc(u), () => {});
    return () => {
      live = false;
    };
  }, [k, img.file, img.type]);
  return (
    <figure className={index % 5 === 0 ? 'is-wide' : ''}>
      <a href={src ?? undefined} target="_blank" rel="noopener" style={{ ['--r' as string]: index % 5 === 0 ? '16 / 8' : '4 / 3' }} aria-label={label}>
        {src ? <img src={src} alt="" decoding="async" /> : <span className="lg-private-ph" aria-hidden="true" />}
      </a>
      <figcaption><span>{label}</span><span className="sx-mono">{String(index + 1).padStart(2, '0')}</span></figcaption>
    </figure>
  );
}

/**
 * The private part of a client project page. Without a vault (or without material for this project) it is the
 * plain "details withheld" note it replaced; locked, it offers sign-in; open, it shows the material.
 */
export function PrivateProjectSection({ slug, fallback }: { slug: string; fallback: { title: L; note: L } }) {
  const { locale } = useI18n();
  const s = usePrivate();
  const has = (s.status === 'locked' || s.status === 'open') && s.vault.slugs.includes(slug);

  if (s.status === 'open' && has) {
    const p = s.payload.projects[slug];
    const text = p?.[locale] ?? p?.en ?? p?.fa;
    const images = p?.images ?? [];
    return (
      <section className="lg-private-open" aria-labelledby="lg-private-h" data-testid="project-private">
        <header>
          <h2 id="lg-private-h"><I name="lock" size={16} /> {pick(words.heading, locale)}</h2>
          <button type="button" className="sx-btn" onClick={signOut}><GlassLayer />{pick(words.signOut, locale)}</button>
        </header>
        {text?.facts?.length ? (
          <dl className="sx-facts">
            {text.facts.map(([k, v]) => (
              <div key={k}><dt>{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        ) : null}
        {text?.paragraphs?.map((t, i) => <p key={i}>{t}</p>)}
        {images.length > 0 && (
          <div className="sx-gallery lg-private-gallery">
            {images.map((img, i) => (
              <PrivateImageFig key={img.file} k={s.key} img={img} index={i} label={img.alt[locale] || img.alt.en || img.alt.fa} />
            ))}
          </div>
        )}
        {!text && !images.length && <p>{pick(words.nothing, locale)}</p>}
      </section>
    );
  }

  return (
    <aside className="sx-redacted" data-testid="project-redacted">
      <I name="lock" />
      <div>
        <strong>{pick(has ? words.title : fallback.title, locale)}</strong>
        <p>{pick(has ? words.lockedNote : fallback.note, locale)}</p>
        {has && (
          <p className="lg-private-cta">
            <button type="button" className="sx-btn" onClick={openPrivateSignIn} data-testid="private-open">
              <GlassLayer />
              <I name="user" /> {pick(words.open, locale)}
            </button>
          </p>
        )}
      </div>
    </aside>
  );
}

/** A settings row for the menu; shown only once a vault exists. */
export function PrivateMenuRow({ className }: { className: string }) {
  const { locale } = useI18n();
  const s = usePrivate(true);
  if (s.status !== 'locked' && s.status !== 'open') return null;
  return (
    <button type="button" className={className} onClick={openPrivateSignIn}>
      <span>{pick(words.title, locale)}</span>
      <b>
        <I name="lock" size={16} /> {s.status === 'open' ? s.user : pick(words.go, locale)}
      </b>
    </button>
  );
}
