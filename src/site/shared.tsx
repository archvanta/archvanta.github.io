import { useEffect, type ReactNode } from 'react';
import { useI18n } from '../lib/i18n';
import { brandHref } from '../lib/unifiedRouter';
import { copy, pick, type L } from './content';
import { I } from './icons';
import { GlassLayer } from './GlassLayer';

/** Adds `.is-in` to `.sx-reveal` elements as they enter the viewport. Content stays visible without JS/IO. */
export function useScrollReveal(dep?: unknown) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.sx-reveal:not(.is-in)'));
    const root = document.documentElement;
    if (root.dataset.boot) {
      // Taking over a prerendered page: what is already on screen stays shown (no replayed entrance), then the
      // usual scroll reveal applies to the rest.
      for (const e of els) {
        const r = e.getBoundingClientRect();
        if (r.top < innerHeight && r.bottom > 0) e.classList.add('is-in');
      }
      requestAnimationFrame(() => delete root.dataset.boot);
    }
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      els.forEach((e) => e.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    els.forEach((e) => io.observe(e));
    // Printing never leaves content hidden.
    const show = () => els.forEach((e) => e.classList.add('is-in'));
    window.addEventListener('beforeprint', show);
    return () => {
      io.disconnect();
      window.removeEventListener('beforeprint', show);
    };
  }, [dep]);
}

export function SecHead({ id, label, title, action }: { id?: string; label: L; title: L; action?: ReactNode }) {
  const { locale } = useI18n();
  return (
    <header className="sx-sec-head sx-reveal">
      <span className="sx-mono sx-fa-ok">{pick(label, locale)}</span>
      <h2 id={id} tabIndex={-1}>{pick(title, locale)}</h2>
      {action}
    </header>
  );
}

export function PageHead({ crumb, title, body }: { crumb?: L; title: L; body?: L }) {
  const { locale } = useI18n();
  return (
    <header className="sx-page-head">
      <nav className="sx-crumbs sx-mono sx-fa-ok" aria-label={locale === 'fa' ? 'مسیر' : 'Breadcrumb'}>
        <a href={brandHref('/')}>ARCHVANTA</a>
        <span aria-hidden="true">/</span>
        <span>{pick(crumb ?? title, locale)}</span>
      </nav>
      <h1>{pick(title, locale)}</h1>
      {body && <p>{pick(body, locale)}</p>}
    </header>
  );
}

export function Arrow({ size = 16 }: { size?: number }) {
  return <I name="arrow" size={size} className="sx-flip" />;
}

export function ContactCta() {
  const { locale } = useI18n();
  const c = copy.cta;
  return (
    <section className="sx-cta sx-wrap" aria-labelledby="sx-cta-title">
      {/* Display line stays English in both languages, as the owner asked. */}
      <h2 id="sx-cta-title" className="sx-reveal" lang="en" dir="ltr">
        Let’s draw
        <br />
        <span className="sx-serif">something.</span>
      </h2>
      <p className="sx-reveal" style={{ color: 'var(--sx-ink-2)' }}>{pick(c.body, locale)}</p>
      <a className="sx-mail sx-reveal" href="mailto:sadeghimohammadamin83@gmail.com">sadeghimohammadamin83@gmail.com</a>
      <a className="sx-btn sx-reveal" href="/documents/MohammadAmin_Sadeghi_Resume.pdf" download="MohammadAmin_Sadeghi_Resume.pdf"><GlassLayer />
        <I name="download" /> {pick(c.resume, locale)}
      </a>
    </section>
  );
}
