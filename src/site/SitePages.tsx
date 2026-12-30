import { preloadable } from '../lib/preloadable';
import type { AppRoute } from '../lib/unifiedRouter';
import { Entry, Explore, Welcome } from './pages/Explore';
import Home from './pages/Home';
import { DrawingsPage, ProjectPage, WorkPage } from './pages/Work';
import { AboutPage, ContactPage, FrontierPage, VenturesPage } from './pages/Studio';
import PrivatePage from './pages/Private';
import { useI18n } from '../lib/i18n';
import { brandHref } from '../lib/unifiedRouter';
import { pick } from './content';
import { Arrow, PageHead } from './shared';
import './site.css';

// The model viewer and global search keep their earlier implementation.
export const LegacyBrandPages = preloadable(() => import('../brand/pages/BrandPages'));

type BrandRoute = Extract<AppRoute, { kind: 'brand' }>;

export default function SitePages({ route }: { route: BrandRoute }) {
  let body;
  switch (route.page) {
    case 'home':
      return <Entry />;
    case 'guest':
      return <Welcome />;
    case 'studio':
      body = <Home />;
      break;
    case 'work':
    case 'projects':
      if (!['data-hall', 'archive'].includes(route.params.get('view') ?? '')) return <Explore key={route.params.get('view')} savedOnly={route.params.get('view') === 'saved'} />;
      body = <WorkPage params={route.params} />;
      break;
    case 'project':
      body = <ProjectPage slug={route.slug} />;
      break;
    case 'drawings':
      body = <DrawingsPage params={route.params} />;
      break;
    case 'about':
    case 'portfolio':
    case 'expertise':
      body = <AboutPage />;
      break;
    case 'ventures':
    case 'lab':
      body = <VenturesPage />;
      break;
    case 'venture':
      body = route.slug === 'frontier' ? <FrontierPage /> : <VenturesPage />;
      break;
    case 'contact':
      body = <ContactPage />;
      break;
    case 'private':
      body = <PrivatePage toHome={route.params.get('next') === 'home'} />;
      break;
    case 'not-found':
      body = <NotFound />;
      break;
    default:
      return <LegacyBrandPages route={route} />;
  }
  return <div className="sx-site">{body}</div>;
}

function NotFound() {
  const { locale } = useI18n();
  return (
    <div className="sx-wrap">
      <PageHead
        title={{ en: 'Page not found', fa: 'صفحه پیدا نشد' }}
        body={{ en: 'There is no page at this address. It may have moved.', fa: 'در این نشانی صفحه‌ای نیست. شاید جابه‌جا شده باشد.' }}
      />
      <p style={{ paddingBlock: 40 }}>
        <a className="sx-link" href={brandHref('/')}>
          {pick({ en: 'Back to the home page', fa: 'بازگشت به صفحهٔ اصلی' }, locale)} <Arrow />
        </a>
      </p>
    </div>
  );
}
