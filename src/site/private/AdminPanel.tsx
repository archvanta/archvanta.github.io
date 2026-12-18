import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useI18n } from '../../lib/i18n';
import { pick, type L } from '../content';
import { I } from '../icons';
import { generatePassword, MIN_PASSWORD, PrivateError, SLUG_RE, type PrivateBackend, type PrivateImage, type PrivateProject, type ProjectDraft, type Viewer } from './backend';
import { errorText, pc } from './copy';
import { lText, PrivateFigure, useSignedUrls } from '../pages/Private';

const emptyL = (): L => ({ en: '', fa: '' });
const orNull = (v: L): L | null => (v.en.trim() || v.fa.trim() ? { en: v.en.trim(), fa: v.fa.trim() } : null);

function useErr() {
  const { locale } = useI18n();
  return (e: unknown) => pick(errorText[e instanceof PrivateError ? e.kind : 'unknown'], locale);
}

/** Owner tools: who may sign in, and what they see. The database checks the admin role on every call. */
export default function AdminPanel({ api, projects, onChange }: { api: PrivateBackend; projects: PrivateProject[]; onChange: () => Promise<void> }) {
  return (
    <div className="sx-private-admin" data-testid="private-admin">
      <People api={api} />
      <Projects api={api} projects={projects} onChange={onChange} />
      <OwnPassword api={api} />
    </div>
  );
}

function Panel({ title, body, children, id }: { title: L; body?: L; children: ReactNode; id: string }) {
  const { locale } = useI18n();
  return (
    <section className="sx-private-panel" aria-labelledby={id}>
      <h2 id={id}>{pick(title, locale)}</h2>
      {body && <p className="sx-private-fine">{pick(body, locale)}</p>}
      {children}
    </section>
  );
}

function PasswordInput({ value, onChange, label, autoComplete = 'new-password' }: { value: string; onChange: (v: string) => void; label: L; autoComplete?: string }) {
  const { locale } = useI18n();
  return (
    <label className="sx-field">
      <span>{pick(label, locale)}</span>
      <span className="sx-field-row">
        <input type="text" dir="ltr" autoComplete={autoComplete} spellCheck={false} minLength={MIN_PASSWORD} value={value} onChange={(e) => onChange(e.target.value)} />
        <button type="button" className="sx-field-btn" onClick={() => onChange(generatePassword())}>{pick(pc.generate, locale)}</button>
      </span>
    </label>
  );
}

function CopyButton({ text }: { text: string }) {
  const { locale } = useI18n();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="sx-field-btn"
      onClick={() =>
        navigator.clipboard?.writeText(text).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1600);
        })
      }
    >
      {pick(done ? pc.copied : pc.copy, locale)}
    </button>
  );
}

/* ------------------------------------------------------------------ people */

function People({ api }: { api: PrivateBackend }) {
  const { locale } = useI18n();
  const err = useErr();
  const [list, setList] = useState<Viewer[] | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState(() => generatePassword());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ error?: string; created?: string } | null>(null);
  const [resetFor, setResetFor] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState('');

  const load = useCallback(() => api.viewers().then(setList).catch((e) => setMsg({ error: err(e) })), [api]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    load();
  }, [load]);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const u = username.trim().toLowerCase();
      await api.createViewer(u, password, note.trim());
      setMsg({ created: `${pick(pc.username, locale)}: ${u}\n${pick(pc.password, locale)}: ${password}\n${window.location.origin}${window.location.pathname}` });
      setUsername('');
      setNote('');
      setPassword(generatePassword());
      await load();
    } catch (e2) {
      setMsg({ error: err(e2) });
    } finally {
      setBusy(false);
    }
  };

  const remove = async (v: Viewer) => {
    if (!window.confirm(`${pick(pc.confirmRemove, locale)} ${v.username}`)) return;
    try {
      await api.removeViewer(v.user_id);
      await load();
    } catch (e) {
      setMsg({ error: err(e) });
    }
  };

  const reset = async (v: Viewer) => {
    try {
      await api.setViewerPassword(v.user_id, resetPw);
      setMsg({ created: `${pick(pc.username, locale)}: ${v.username}\n${pick(pc.password, locale)}: ${resetPw}` });
      setResetFor(null);
      setResetPw('');
    } catch (e) {
      setMsg({ error: err(e) });
    }
  };

  const fmt = (iso: string | null) => (iso ? new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso)) : pick(pc.never, locale));

  return (
    <Panel id="pw-people" title={pc.people} body={pc.peopleBody}>
      <ul className="sx-private-people" data-testid="private-people">
        {(list ?? []).map((v) => (
          <li key={v.user_id}>
            <div>
              <b dir="ltr">{v.username}</b> {v.is_admin && <span className="sx-chip">{pick(pc.admin, locale)}</span>}
              {v.note && <span className="sx-private-fine"> · {v.note}</span>}
              <div className="sx-private-fine">{pick(pc.lastSeen, locale)}: {fmt(v.last_sign_in_at)}</div>
            </div>
            {!v.is_admin && (
              <div className="sx-private-actions">
                {resetFor === v.user_id ? (
                  <>
                    <PasswordInput label={pc.newPassword} value={resetPw} onChange={setResetPw} />
                    <button type="button" className="sx-btn" onClick={() => reset(v)}>{pick(pc.save, locale)}</button>
                    <button type="button" className="sx-field-btn" onClick={() => setResetFor(null)}>{pick(pc.cancel, locale)}</button>
                  </>
                ) : (
                  <>
                    <button type="button" className="sx-field-btn" onClick={() => { setResetFor(v.user_id); setResetPw(generatePassword()); }}>{pick(pc.setPassword, locale)}</button>
                    <button type="button" className="sx-field-btn sx-danger" onClick={() => remove(v)}>{pick(pc.remove, locale)}</button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <form className="sx-private-form" onSubmit={create} data-testid="private-add-person">
        <h3>{pick(pc.addPerson, locale)}</h3>
        <div className="sx-private-grid">
          <label className="sx-field">
            <span>{pick(pc.username, locale)}</span>
            <input dir="ltr" autoComplete="off" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} name="new-username" />
          </label>
          <PasswordInput label={pc.password} value={password} onChange={setPassword} />
          <label className="sx-field sx-span-2">
            <span>{pick(pc.note, locale)}</span>
            <input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} name="new-note" />
          </label>
        </div>
        <button type="submit" className="sx-btn sx-btn--solid" disabled={busy || !username}>{pick(pc.create, locale)}</button>
      </form>
      {msg?.error && <p className="sx-private-error" role="alert">{msg.error}</p>}
      {msg?.created && (
        <div className="sx-private-created" role="status" data-testid="private-created">
          <p>{pick(pc.created, locale)}</p>
          <pre dir="ltr">{msg.created}</pre>
          <CopyButton text={msg.created} />
        </div>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------ projects */

const blank = (sort: number): ProjectDraft => ({
  slug: '',
  sort,
  published: false,
  title: emptyL(),
  summary: null,
  body: null,
  year: null,
  role: null,
  facts: [],
  images: [],
});

function Projects({ api, projects, onChange }: { api: PrivateBackend; projects: PrivateProject[]; onChange: () => Promise<void> }) {
  const { locale } = useI18n();
  const [editing, setEditing] = useState<ProjectDraft | null>(null);
  return (
    <Panel id="pw-projects" title={pc.projectsAdmin} body={pc.projectsAdminBody}>
      {editing ? (
        <Editor
          api={api}
          draft={editing}
          onDone={async () => {
            setEditing(null);
            await onChange();
          }}
        />
      ) : (
        <>
          <ul className="sx-private-people">
            {projects.map((p) => (
              <li key={p.id}>
                <div>
                  <b>{lText(p.title, locale) || p.slug}</b> {!p.published && <span className="sx-chip">{pick(pc.draft, locale)}</span>}
                  <div className="sx-private-fine"><span dir="ltr">{p.slug}</span> · {pick(pc.fileCount, locale).replace('{n}', p.images.length.toLocaleString(locale === 'fa' ? 'fa-IR' : 'en'))}</div>
                </div>
                <div className="sx-private-actions">
                  <button type="button" className="sx-field-btn" onClick={() => setEditing(p)}>{pick(pc.edit, locale)}</button>
                </div>
              </li>
            ))}
          </ul>
          <button type="button" className="sx-btn" onClick={() => setEditing(blank((projects.at(-1)?.sort ?? 0) + 1))} data-testid="private-new-project">
            <I name="plus" /> {pick(pc.newProject, locale)}
          </button>
        </>
      )}
    </Panel>
  );
}

function Bilingual({ label, value, onChange, multiline }: { label: L; value: L; onChange: (v: L) => void; multiline?: boolean }) {
  const { locale } = useI18n();
  const Field = multiline ? 'textarea' : 'input';
  return (
    <fieldset className="sx-private-bi">
      <legend>{pick(label, locale)}</legend>
      <label className="sx-field">
        <span>{pick(pc.english, locale)}</span>
        <Field dir="ltr" lang="en" value={value.en} rows={multiline ? 8 : undefined} onChange={(e) => onChange({ ...value, en: e.target.value })} />
      </label>
      <label className="sx-field">
        <span>{pick(pc.persian, locale)}</span>
        <Field dir="rtl" lang="fa" value={value.fa} rows={multiline ? 8 : undefined} onChange={(e) => onChange({ ...value, fa: e.target.value })} />
      </label>
    </fieldset>
  );
}

function Editor({ api, draft, onDone }: { api: PrivateBackend; draft: ProjectDraft; onDone: () => Promise<void> }) {
  const { locale } = useI18n();
  const err = useErr();
  const [p, setP] = useState<ProjectDraft>(draft);
  const [summary, setSummary] = useState<L>(draft.summary ?? emptyL());
  const [body, setBody] = useState<L>(draft.body ?? emptyL());
  const [role, setRole] = useState<L>(draft.role ?? emptyL());
  const [busy, setBusy] = useState<'save' | 'upload' | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Files uploaded in this session but not saved yet: removed again on cancel.
  const [fresh, setFresh] = useState<string[]>([]);
  const paths = useMemo(() => p.images.map((i) => i.path), [p.images]);
  const urls = useSignedUrls(api, paths);

  const setImages = (images: PrivateImage[]) => setP((x) => ({ ...x, images }));
  const move = (i: number, d: -1 | 1) => {
    const next = [...p.images];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j]!, next[i]!];
    setImages(next);
  };

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy('save');
    setError(null);
    setMsg(null);
    try {
      const saved = await api.saveProject({ ...p, slug: p.slug.trim().toLowerCase(), summary: orNull(summary), body: orNull(body), role: orNull(role) });
      // Files taken out of the list are deleted from the store once the project no longer points at them.
      const dropped = (draft.images ?? []).map((i) => i.path).filter((x) => !saved.images.some((i) => i.path === x));
      if (dropped.length) await api.removeFiles(dropped).catch(() => undefined);
      setP(saved);
      setFresh([]);
      setMsg(pick(pc.saved, locale));
      return saved;
    } catch (e2) {
      setError(err(e2));
      return null;
    } finally {
      setBusy(null);
    }
  };

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    const slug = p.slug.trim().toLowerCase();
    if (!SLUG_RE.test(slug)) {
      setError(pick(errorText.slug, locale));
      return;
    }
    setBusy('upload');
    setError(null);
    try {
      const added: PrivateImage[] = [];
      for (const f of Array.from(files)) {
        if (f.size > 25 * 1024 * 1024) continue;
        added.push({ path: await api.upload(slug, f), caption: null });
      }
      setFresh((x) => [...x, ...added.map((a) => a.path)]);
      setImages([...p.images, ...added]);
    } catch (e2) {
      setError(err(e2));
    } finally {
      setBusy(null);
    }
  };

  const cancel = async () => {
    if (fresh.length) await api.removeFiles(fresh).catch(() => undefined);
    await onDone();
  };

  const del = async () => {
    if (!p.id || !window.confirm(pick(pc.confirmDelete, locale))) return;
    try {
      await api.deleteProject(p as PrivateProject);
      await onDone();
    } catch (e2) {
      setError(err(e2));
    }
  };

  return (
    <form className="sx-private-form sx-private-editor" onSubmit={save} data-testid="private-editor">
      <div className="sx-private-grid">
        <label className="sx-field">
          <span>{pick(pc.slug, locale)}</span>
          <input dir="ltr" required pattern={SLUG_RE.source} value={p.slug} onChange={(e) => setP({ ...p, slug: e.target.value })} name="slug" />
        </label>
        <label className="sx-field">
          <span>{pick(pc.year, locale)}</span>
          <input dir="ltr" maxLength={20} value={p.year ?? ''} onChange={(e) => setP({ ...p, year: e.target.value })} name="year" />
        </label>
        <label className="sx-field">
          <span>{pick(pc.order, locale)}</span>
          <input type="number" dir="ltr" value={p.sort} onChange={(e) => setP({ ...p, sort: Number(e.target.value) || 0 })} name="sort" />
        </label>
        <label className="sx-check">
          <input type="checkbox" checked={p.published} onChange={(e) => setP({ ...p, published: e.target.checked })} name="published" />
          <span>{pick(pc.published, locale)}</span>
        </label>
      </div>
      <Bilingual label={pc.fTitle} value={p.title} onChange={(title) => setP({ ...p, title })} />
      <Bilingual label={pc.fSummary} value={summary} onChange={setSummary} multiline />
      <Bilingual label={pc.fRole} value={role} onChange={setRole} />
      <Bilingual label={pc.fBody} value={body} onChange={setBody} multiline />

      <fieldset className="sx-private-bi sx-private-files">
        <legend>{pick(pc.files, locale)}</legend>
        <p className="sx-private-fine">{pick(pc.filesBody, locale)}</p>
        {p.images.map((img, i) => (
          <div key={img.path} className="sx-private-file">
            <PrivateFigure img={img} url={urls[img.path]} />
            <div className="sx-private-file-side">
              <Bilingual
                label={pc.caption}
                value={img.caption ?? emptyL()}
                onChange={(caption) => setImages(p.images.map((x, k) => (k === i ? { ...x, caption: orNull(caption) ?? caption } : x)))}
              />
              <div className="sx-private-actions">
                <button type="button" className="sx-field-btn" onClick={() => move(i, -1)} disabled={i === 0}>{pick(pc.moveUp, locale)}</button>
                <button type="button" className="sx-field-btn" onClick={() => move(i, 1)} disabled={i === p.images.length - 1}>{pick(pc.moveDown, locale)}</button>
                <button type="button" className="sx-field-btn sx-danger" onClick={() => setImages(p.images.filter((_, k) => k !== i))}>{pick(pc.remove, locale)}</button>
              </div>
            </div>
          </div>
        ))}
        <label className="sx-btn sx-private-upload">
          <I name="plus" /> {pick(busy === 'upload' ? pc.uploading : pc.addFiles, locale)}
          <input type="file" multiple accept="image/webp,image/jpeg,image/png,application/pdf" disabled={!!busy} onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
        </label>
      </fieldset>

      {error && <p className="sx-private-error" role="alert">{error}</p>}
      {msg && <p className="sx-private-fine" role="status">{msg}</p>}
      <div className="sx-private-actions">
        <button type="submit" className="sx-btn sx-btn--solid" disabled={!!busy}>{pick(busy === 'save' ? pc.saving : pc.save, locale)}</button>
        <button type="button" className="sx-btn" onClick={async () => ((await save()) ? onDone() : undefined)} disabled={!!busy}>{pick(pc.saveClose, locale)}</button>
        <button type="button" className="sx-field-btn" onClick={cancel}>{pick(pc.cancel, locale)}</button>
        {p.id && <button type="button" className="sx-field-btn sx-danger" onClick={del}>{pick(pc.deleteProject, locale)}</button>}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ own password */

function OwnPassword({ api }: { api: PrivateBackend }) {
  const { locale } = useI18n();
  const err = useErr();
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState<{ ok?: boolean; text: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.changeOwnPassword(pw);
      setPw('');
      setMsg({ ok: true, text: pick(pc.passwordSet, locale) });
    } catch (e2) {
      setMsg({ text: err(e2) });
    }
  };
  return (
    <Panel id="pw-own" title={pc.myPassword} body={pc.myPasswordBody}>
      <form className="sx-private-form sx-private-inline" onSubmit={submit}>
        <label className="sx-field">
          <span>{pick(pc.newPassword, locale)}</span>
          <input type="password" dir="ltr" autoComplete="new-password" minLength={MIN_PASSWORD} value={pw} onChange={(e) => setPw(e.target.value)} />
        </label>
        <button type="submit" className="sx-btn" disabled={pw.length < MIN_PASSWORD}>{pick(pc.change, locale)}</button>
      </form>
      {msg && <p className={msg.ok ? 'sx-private-fine' : 'sx-private-error'} role={msg.ok ? 'status' : 'alert'}>{msg.text}</p>}
    </Panel>
  );
}
