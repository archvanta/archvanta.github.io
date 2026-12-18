/**
 * The liquid-glass button surface from liqui.design (MIT), built on its refraction kernel
 * `@liqui-design/glass`. The registry's own button.tsx could not be fetched here, so this ports
 * its glass variant with the same defaults (radius → capsule, blur 1, refraction 45, bezel 11)
 * as a layer that sits behind a button's own content. Chromium refracts the page behind it;
 * Safari and Firefox fall back to frosted blur. Solid buttons stay flat, as in liqui.
 */
import { LiquiGlass } from '@liqui-design/glass';
import '@liqui-design/glass/tokens.css';
import '@liqui-design/glass/styles.css';

export function GlassLayer({ radius = 999, refraction = 45, bezel = 11 }: { radius?: number; refraction?: number; bezel?: number }) {
  return (
    <LiquiGlass
      aria-hidden="true"
      className="lg-glass-layer"
      radius={radius}
      blur={1}
      refraction={refraction}
      bezel={bezel}
      frost={0.35}
      specular={0.9}
    />
  );
}
