import {configure} from '@testing-library/dom';
import '@testing-library/jest-dom/vitest';
import { beforeEach } from 'vitest';

// Legacy FRONTIER intro coverage is isolated from unit tests; ARCHVANTA's home opening is permanent.
beforeEach(() => {
  if (typeof window !== 'undefined') window.sessionStorage.setItem('signal-ai:intro-seen:v1', '1');
});

if(typeof HTMLDialogElement!=='undefined'){HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','')};HTMLDialogElement.prototype.close=function(){this.removeAttribute('open')}}

configure({asyncUtilTimeout:3000});

// jsdom has no CSS.supports; the glass kernel asks it which tier to draw (here: plain frost).
if (typeof window !== 'undefined' && typeof window.CSS?.supports !== 'function') {
  Object.defineProperty(window, 'CSS', { value: { ...(window.CSS ?? {}), supports: () => false }, configurable: true });
}
if (typeof window !== 'undefined' && typeof window.ResizeObserver !== 'function') {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
}
