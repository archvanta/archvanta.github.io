import { lazy, type ComponentType } from 'react';

/**
 * React.lazy that can be loaded ahead of the first render. A prerendered page (scripts/prerender.mjs) is already on
 * screen when the app starts; loading its code first lets React replace it in one step instead of showing a loading
 * state in between.
 */
export function preloadable<P extends object>(factory: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | null = null;
  const Lazy = lazy(factory);
  const Component = (props: P) => {
    const C = loaded;
    return C ? <C {...props} /> : <Lazy {...props} />;
  };
  Component.preload = () =>
    factory().then((m) => {
      loaded = m.default;
    });
  return Component;
}
