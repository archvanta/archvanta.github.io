// A portable, local-only entry review. Never placed in dist or deployed.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { pathToFileURL } from 'node:url';

export async function captureReview(browser, host, dist, out) {
  const data = (file, type) => 'data:' + type + ';base64,' + readFileSync(join(dist, file)).toString('base64');
  const module = ts.transpileModule(readFileSync('src/site/journey.ts','utf8'), {
    compilerOptions: { target:ts.ScriptTarget.ES2022, module:ts.ModuleKind.ESNext },
  }).outputText.replace('export function mountJourney', 'function mountJourney');
  for (const [width,height,locale,theme] of [[390,844,'en','light'], [360,800,'fa','dark'],[1440,900,'en','dark'],[1440,900,'fa','light']]) {
    const page = await browser.newPage({viewport:{width,height},colorScheme:theme,locale});
    const prefix = locale === 'fa' ? '/fa/' : '/';
    const name = width + '-' + locale;
    const snapshot = async label => {
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(380);
      await page.screenshot({path:join(out, name+'-'+label+'.png')});
    };
    await page.goto(host+prefix);
    await page.locator('.av-mounted').waitFor();
    await snapshot('entry');
    if (width === 1440) {
      // Use the same pre-rendered components and scene function as the build, with only local image + font data.
      const markup = await page.evaluate(() => {
        const root = document.querySelector('.av-journey').cloneNode(true);
        root.querySelector('source').remove();
        root.querySelector('img').removeAttribute('src');
        root.removeAttribute('style');
        root.classList.remove('av-mounted');
        const top = document.querySelector('.av-arrive .sx-brand').outerHTML;
        return { top, body:root.outerHTML };
      });
      const fontCSS = await page.evaluate(() => Array.from(document.styleSheets).flatMap(sheet => Array.from(sheet.cssRules))
        .filter(rule => rule instanceof CSSFontFaceRule && /geist-latin-wght|estedad-arabic-wght/.test(rule.cssText))
        .map(rule => rule.cssText).join('\n'));
      const fonts = fontCSS.replace(/url\(["']?([^"')]+)["']?\)/g, (_,url) => 'url("'+data(new URL(url,host).pathname,'font/woff2')+'")');
      const css = ['explore','journey'].map(file => readFileSync('src/site/'+file+'.css','utf8')).join('\n')
        .replaceAll('/work-media/sized/v29-960.webp',data('work-media/sized/v29-960.webp','image/webp'))
        .replaceAll('/images/data-hall/aisle-960.jpg',data('images/data-hall/aisle-960.jpg','image/jpeg'));
      const other = locale === 'fa' ? 'en' : 'fa';
      const body = markup.body.replace('<img ', '<img src="'+data('images/data-hall/aisle-960.jpg','image/jpeg')+'" ')
        .replaceAll('href="'+prefix+'guest/"','href="#home"')
        .replaceAll('href="/frontier/"','href="https://archvanta.github.io/frontier/"')
        .replaceAll('href="'+prefix+'private/?next=home"','href="https://archvanta.github.io'+prefix+'private/"');
      const top = markup.top.replace('href="'+prefix+'"','href="#start"');
      const html = '<!doctype html><html data-site="brand" data-theme="dark" lang="'+locale+'" dir="'+(locale==='fa'?'rtl':'ltr')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ARCHVANTA · Entry review</title><style>'+fonts+css+
        '*{box-sizing:border-box}body{margin:0;background:#060a10;color:white;--sx-header:64px;--sx-accent-ink:#ffb074;--sx-display:"Geist Variable",Arial,sans-serif;--sx-mono:monospace;--sx-fa:"Estedad Variable",Tahoma,sans-serif;--sx-font:var(--sx-display)}body:lang(fa){--sx-font:var(--sx-fa)}header{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:0 5%;height:64px;z-index:5}header a{display:flex;align-items:center;gap:9px;text-decoration:none;color:white}header .sx-brand{direction:ltr}header .sx-wordmark{font:650 17px var(--sx-display)}header svg{width:30px;height:30px}.av-journey{--sx-bg:#060a10;--sx-ink:#fff}.av-journey .av-solid{background:#fff;color:#060a10}#home{display:none}#home:target{display:block}body:has(#home:target) .av-journey{display:none}#home img{width:100%;display:block}#home a{display:block;padding:14px;color:white}</style><body id="start"><header class="av-top av-arrive">'+top+'<a href="Entry-'+other+'.html">'+(other==='fa'?'فارسی':'EN')+'</a></header>'+body+
        '<section id="home"><a href="#start">'+(locale==='fa'?'بازگشت به ورودی':'Back to entry')+'</a><picture><source media="(max-width:760px)" srcset="'+(locale==='fa'?'360':'390')+'-'+locale+'-home.png"><img alt="Home preview" src="'+name+'-home.png"></picture></section><script>'+module+';mountJourney(document.querySelector(".av-journey"));window.onhashchange=()=>{if(location.hash!=="#av-form")window.scrollTo(0,0)};</script></body></html>';
      const file = join(out,'Entry-'+locale+'.html');
      writeFileSync(file,html);
      const local = await browser.newPage({viewport:{width:locale==='fa'?360:390,height:800},hasTouch:true});
      const errors = [];
      local.on('pageerror',error=>errors.push(error.message));
      await local.goto(pathToFileURL(file).href);
      await local.locator('.av-mounted').waitFor({timeout:5000});
      await local.evaluate(()=>document.fonts.ready);
      const aboveFold = await local.locator('.av-first .av-actions a').evaluateAll(links=>
        links.length===2 && links.every(link=>{
          const r=link.getBoundingClientRect();
          return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth;
        }));
      if (!aboveFold) throw Error('Offline entry CTAs outside viewport: '+locale);
      await local.locator('.av-first a[href="#home"]').tap({timeout:5000});
      await local.locator('#home:target').waitFor({timeout:5000});
      if (errors.length) throw Error('Offline journey script: '+errors.join(' / '));
      await local.close();
    }
    for(const [i,label] of ['form','aisle','frontier'].entries()){
      await page.locator('.av-chapter').nth(i+1).evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-64,behavior:'instant'}));
      await snapshot(label);
    }
    for(const [url,label] of [['guest/','home'],['work/','work'],['about/','about']]) {
      await page.goto(host+prefix+url);
      await page.locator('html[data-app=ready]').waitFor();
      await snapshot(label);
    }
    await page.close();
  }
}
