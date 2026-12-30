import { expect, test } from '@playwright/test';

for (const [width, height] of [[360,800],[390,844],[1440,900]] as const) {
  for (const theme of ['light','dark'] as const) {
    test(`guest journey ${width} ${theme}`, async ({ page }) => {
      await page.setViewportSize({width,height});
      await page.emulateMedia({ colorScheme: theme, reducedMotion:'reduce' });
      const errors: string[] = [];
      page.on('pageerror', err => errors.push(err.message));
      await page.goto('/');
      const html = page.locator('html');
      await expect(html).toHaveAttribute('data-app','ready');
      await expect(html).toHaveAttribute('data-theme', theme);
      await expect(page.getByRole('link',{name:'Sign in',exact:true})).toHaveAttribute('href','/private/?next=home');
      await page.getByRole('link',{name:'Continue as guest'}).click();
      await expect(page).toHaveURL(/\/guest\/$/);
      await expect(page.locator('main h1')).toContainText('Architecture');
      await expect(page.getByTestId('work-card')).toHaveCount(0);
      await page.getByRole('button',{name:'Request a Project'}).click();
      const form = page.locator('dialog.av-request');
      await form.locator('input').fill('example@example.org');
      await form.locator('textarea').fill('Gallery design');
      await form.getByRole('button',{name:'Review request'}).click();
      await expect(form.locator('[href^="mailto:"]')).toHaveAttribute('href',/Gallery%20design/);
      await page.keyboard.press('Escape');
      await page.getByRole('link',{name:'See the Work'}).click();
      await expect(page.getByTestId('work-card')).toHaveCount(9);
      await page.locator('#work-query').fill('رامسر');
      await expect(page.getByTestId('work-card')).toHaveCount(1);
      await page.locator('.av-save').click();
      await page.locator('.av-filters').getByRole('button',{name:'Saved'}).click();
      await expect(page.getByTestId('work-card')).toHaveCount(1);
      if (width < 981) await page.locator('.sx-menu-btn').click();
      await page.locator(width < 981 ? '.sx-drawer' : '.sx-nav').getByRole('link',{name:'About',exact:true}).click();
      await expect(page).toHaveURL(/\/about\/$/);
      await page.evaluate(() => window.scrollTo(0, 240));
      await expect(page.locator('.av-inner')).toHaveAttribute('data-scrolled', 'true');
      const language = page.locator('.sx-lang');
      await language.click();
      await expect(html).toHaveAttribute('dir','rtl');
      await language.focus();
      await expect(language).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(html).toHaveAttribute('dir','ltr');
      await language.click();
      await expect(html).toHaveAttribute('dir','rtl');
      await page.locator('.sx-tools button[title]').first().click();
      const other = theme === 'light' ? 'dark' : 'light';
      await expect(html).toHaveAttribute('data-theme',other);
      await page.reload();
      await expect(html).toHaveAttribute('data-theme',other);
      await page.locator('.av-quick input').fill('museum');
      await page.locator('.av-quick input').press('Enter');
      await expect(page).toHaveURL(/\/fa\/search\/\?q=museum/);
      expect(errors).toEqual([]);
    });
  }
}
