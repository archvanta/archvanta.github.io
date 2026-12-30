import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useI18n } from '../../lib/i18n';
import { go } from '../../lib/router';
import { brandHref } from '../../lib/unifiedRouter';
import { pick, type L } from '../content';
import { I } from '../icons';
import { Arrow } from '../shared';
import { PrivateError, privateBackend, type Access, type PrivateBackend, type PrivateImage, type PrivateProject } from '../private/backend';
import { errorText, pc } from '../private/copy';
import '../private/private.css';

const AdminPanel = lazy(() => import('../private/AdminPanel'));

type State =
  | { s: 'loading' }
  | { s: 'off' }
  | { s: 'out' }
  | { s: 'in'; user: string; access: Access; projects: PrivateProject[] };

/** Signed links last 10 minutes; ask for fresh ones a little before that. */
const URL_REFRESH_MS = 8 * 60 * 1000;

export const isPdf = (path: string) => /\.pdf$/i.test(path);
export const lText = (v: L | null | undefined, locale: 'en' | 'fa') => (v ? v[locale] || v[locale === 'fa' ? 'en' : 'fa'] : '');

export function useSignedUrls(api: PrivateBackend | null, paths: string[]) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const key = paths.join('\n');
  useEffect(() => {
    if (!api || !key) return;
    let alive = true;
    const load = () =>
      api
        .fileUrls(key.split('\n'))
        .then((u) => alive && setUrls(u))
        .catch(() => undefined);
    load();
    const id = window.setInterval(load, URL_REFRESH_MS);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [api, key]);
  return urls;
}

export default function PrivatePage({ toHome = false }: { toHome?: boolean } = {}) {
  const { locale } = useI18n();
  const [state, setState] = useState<State>({ s: 'loading' });
  const [api, setApi] = useState<PrivateBackend | null>(null);
  const [tab, setTab] = useState<'work' | 'admin'>('work');

  const enter = useCallback(async (b: PrivateBackend, user: string) => {
    const access = await b.access();
    const projects = access === 'none' ? [] : await b.projects();
    setState({ s: 'in', user, access, projects });
  }, []);

  useEffect(() => {
    const p = privateBackend();
    if (!p) {
      setState({ s: 'off' });
      return;
    }
    let alive = true;
    p.then(async (b) => {
      if (!alive) return;
      setApi(b);
      const user = await b.current();
      if (!alive) return;
      if (user) await enter(b, user);
      else setState({ s: 'out' });
    }).catch(() => alive && setState({ s: 'out' }));
    return () => {
      alive = false;
    };
  }, [enter]);

  useEffect(() => {
    if (toHome && state.s === 'in' && state.access !== 'none') go(brandHref('/guest'), true);
  }, [toHome, state]);

  const signOut = async () => {
    await api?.signOut().catch(() => undefined);
    setTab('work');
    setState({ s: 'out' });
  };

  const reload = useCallback(async () => {
    if (api && state.s === 'in') setState({ ...state, projects: await api.projects() });
  }, [api, state]);

  return (
    <div className="sx-wrap sx-private" data-access={state.s} data-testid="private-page">
      <header className="sx-page-head sx-private-head">
        <nav className="sx-crumbs sx-mono sx-fa-ok" aria-label={locale === 'fa' ? 'مسیر' : 'Breadcrumb'}>
          <a href={brandHref('/guest')}>ARCHVANTA</a>
          <span aria-hidden="true">/</span>
          <span>{pick(pc.crumb, locale)}</span>
        </nav>
        <span className="sx-private-kicker sx-mono sx-fa-ok"><I name="lock" size={14} /> {pick(pc.kicker, locale)}</span>
        <h1>{pick(pc.title, locale)}</h1>
        <p>{pick(pc.lede, locale)}</p>
        {state.s === 'out' && <a className="sx-link" href={brandHref('/guest')}>
          {locale === 'fa' ? 'ادامه به‌عنوان مهمان' : 'Continue as guest'} <Arrow />
        </a>}
      </header>

      {state.s === 'loading' && <p className="sx-private-status" role="status">{pick(pc.loading, locale)}</p>}
      {state.s === 'off' && <p className="sx-private-status" data-testid="private-off">{pick(pc.off, locale)}</p>}
      {state.s === 'out' && api && <SignIn api={api} onIn={(user) => enter(api, user)} />}
      {state.s === 'in' && (
        <section className="sx-private-in" aria-live="polite">
          <div className="sx-private-bar">
            <span className="sx-mono sx-fa-ok">
              {pick(pc.signedInAs, locale)} <b dir="ltr">{state.user}</b>
            </span>
            {state.access === 'admin' && (
              <div className="sx-filter" role="tablist" aria-label={pick(pc.tabAdmin, locale)}>
                <button type="button" role="tab" aria-selected={tab === 'work'} aria-pressed={tab === 'work'} onClick={() => setTab('work')}>{pick(pc.tabWork, locale)}</button>
                <button type="button" role="tab" aria-selected={tab === 'admin'} aria-pressed={tab === 'admin'} onClick={() => setTab('admin')} data-testid="private-tab-admin">{pick(pc.tabAdmin, locale)}</button>
              </div>
            )}
            <button type="button" className="sx-btn" onClick={signOut} data-testid="private-signout">{pick(pc.signOut, locale)}</button>
          </div>

          {state.access === 'none' ? (
            <div className="sx-private-card" data-testid="private-not-invited">
              <p>{pick(pc.notInvited, locale)}</p>
              <a className="sx-link" href={brandHref('/contact')}>{pick(pc.requestAccess, locale)} <Arrow /></a>
            </div>
          ) : tab === 'admin' && state.access === 'admin' && api ? (
            <Suspense fallback={<p className="sx-private-status">{pick(pc.loading, locale)}</p>}>
              <AdminPanel api={api} projects={state.projects} onChange={reload} />
            </Suspense>
          ) : (
            <ProjectList api={api} projects={state.projects} admin={state.access === 'admin'} />
          )}
        </section>
      )}
    </div>
  );
}

function SignIn({ api, onIn }: { api: PrivateBackend; onIn: (user: string) => Promise<void> }) {
  const { locale } = useI18n();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userRef = useRef<HTMLInputElement>(null);

  useEffect(() => userRef.current?.focus({ preventScroll: true }), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const user = await api.signIn(username, password);
      setPassword('');
      await onIn(user);
    } catch (err) {
      setError(pick(errorText[err instanceof PrivateError ? err.kind : 'unknown'], locale));
      setBusy(false);
    }
  };

  return (
    <form className="sx-private-card sx-private-login" onSubmit={submit} data-testid="private-login" noValidate>
      <label className="sx-field">
        <span>{pick(pc.username, locale)}</span>
        <input
          ref={userRef}
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          dir="ltr"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
      </label>
      <label className="sx-field">
        <span>{pick(pc.password, locale)}</span>
        <span className="sx-field-row">
          <input
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            dir="ltr"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="sx-field-btn" onClick={() => setShow((v) => !v)} aria-pressed={show}>
            {pick(show ? pc.hidePassword : pc.showPassword, locale)}
          </button>
        </span>
      </label>
      {error && <p className="sx-private-error" role="alert">{error}</p>}
      <button type="submit" className="sx-btn sx-btn--solid" disabled={busy || !username || !password}>
        <I name="lock" /> {pick(busy ? pc.signingIn : pc.signIn, locale)}
      </button>
      <p className="sx-private-fine">{pick(pc.sessionNote, locale)}</p>
      <p className="sx-private-fine">
        {pick(pc.noAccount, locale)} <a className="sx-link" href={brandHref('/contact')}>{pick(pc.requestAccess, locale)}</a>
      </p>
    </form>
  );
}

function ProjectList({ api, projects, admin }: { api: PrivateBackend | null; projects: PrivateProject[]; admin: boolean }) {
  const { locale } = useI18n();
  const paths = useMemo(() => projects.flatMap((p) => p.images.map((i) => i.path)), [projects]);
  const urls = useSignedUrls(api, paths);
  if (!projects.length) return <p className="sx-private-status" data-testid="private-empty">{pick(pc.empty, locale)}</p>;
  return (
    <>
      <p className="sx-work-note"><I name="lock" /> {pick(pc.confidential, locale)}</p>
      {projects.length > 1 && (
        <nav className="sx-private-toc" aria-label={pick(pc.tabWork, locale)}>
          {projects.map((p, k) => (
            <a key={p.id} href={`#pw-${p.slug}`} className="sx-mono sx-fa-ok">
              {String(k + 1).padStart(2, '0')} · {lText(p.title, locale)}
            </a>
          ))}
        </nav>
      )}
      <div className="sx-private-list" data-testid="private-projects">
        {projects.map((p, k) => (
          <ProjectView key={p.id} p={p} n={k + 1} urls={urls} showDraft={admin && !p.published} />
        ))}
      </div>
    </>
  );
}

function ProjectView({ p, n, urls, showDraft }: { p: PrivateProject; n: number; urls: Record<string, string>; showDraft: boolean }) {
  const { locale } = useI18n();
  const body = lText(p.body, locale)
    .split(/\n\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  return (
    <article className="sx-private-project" id={`pw-${p.slug}`} aria-labelledby={`pw-${p.slug}-t`}>
      <header>
        <span className="sx-mono">{String(n).padStart(2, '0')}</span>
        <h2 id={`pw-${p.slug}-t`}>{lText(p.title, locale)}</h2>
        {showDraft && <span className="sx-chip">{pick(pc.draft, locale)}</span>}
        <dl className="sx-private-meta">
          {p.year && (
            <div>
              <dt>{pick(pc.year, locale)}</dt>
              <dd>{p.year}</dd>
            </div>
          )}
          {lText(p.role, locale) && (
            <div>
              <dt>{pick(pc.role, locale)}</dt>
              <dd>{lText(p.role, locale)}</dd>
            </div>
          )}
          {p.facts.map((f, i) => (
            <div key={i}>
              <dt>{lText(f.label, locale)}</dt>
              <dd>{lText(f.value, locale)}</dd>
            </div>
          ))}
        </dl>
      </header>
      {lText(p.summary, locale) && <p className="sx-private-summary">{lText(p.summary, locale)}</p>}
      {body.map((para, i) => (
        <p key={i} className="sx-private-body">{para}</p>
      ))}
      {p.images.length > 0 && (
        <div className="sx-private-figs">
          {p.images.map((img) => (
            <PrivateFigure key={img.path} img={img} url={urls[img.path]} />
          ))}
        </div>
      )}
    </article>
  );
}

export function PrivateFigure({ img, url }: { img: PrivateImage; url?: string }) {
  const { locale } = useI18n();
  const caption = lText(img.caption, locale);
  if (isPdf(img.path)) {
    return (
      <figure className="sx-private-fig sx-private-fig--pdf">
        <I name="layers" size={28} />
        <figcaption>{caption || img.path.split('/').pop()}</figcaption>
        {url && (
          <a className="sx-link" href={url} target="_blank" rel="noopener noreferrer">{pick(pc.openPdf, locale)} <Arrow /></a>
        )}
      </figure>
    );
  }
  return (
    <figure className="sx-private-fig">
      <div className="sx-private-img">
        {url ? (
          <img src={url} alt={caption} loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable={false} onContextMenu={(e) => e.preventDefault()} />
        ) : (
          <span className="sx-private-img-wait" aria-hidden="true" />
        )}
      </div>
      {(caption || url) && (
        <figcaption>
          <span>{caption}</span>
          {url && (
            <a className="sx-mono sx-fa-ok" href={url} target="_blank" rel="noopener noreferrer">{pick(pc.openFile, locale)}</a>
          )}
        </figcaption>
      )}
    </figure>
  );
}
