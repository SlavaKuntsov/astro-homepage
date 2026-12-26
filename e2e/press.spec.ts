import { expect, test } from './fixtures';

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
	test(`controls respond while held with motion preference ${reducedMotion}`, async ({
		page,
	}) => {
		await page.emulateMedia({ reducedMotion });
		await page.goto('/');
		await page.waitForSelector('html.theme-ready');
		for (const selector of [
			'[data-theme-toggle]',
			'[data-nav-link]',
			'[data-locale-switcher]',
			'[data-cv-download]',
		]) {
			const control = page.locator(selector).first();
			await control.hover();
			await expect(control).toHaveCSS('transform', 'none');
			await page.mouse.down();
			await expect(control).not.toHaveCSS('box-shadow', 'none');
			if (reducedMotion === 'reduce') {
				await expect(control).toHaveCSS('transform', 'none');
			} else {
				await expect(control).not.toHaveCSS('transform', 'none');
			}
			await page.mouse.move(1, 1);
			await page.mouse.up();
			await expect(control).toHaveCSS('transform', 'none');
			await expect(control).toHaveCSS('box-shadow', 'none');
		}
	});
}

test('keyboard navigation reaches the mobile controls and restores focus on Escape', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/ru/');
	await page.waitForSelector('html.theme-ready');
	const toggle = page.locator('[data-theme-toggle]');
	await toggle.focus();
	await page.keyboard.down('Space');
	await expect(toggle).not.toHaveCSS('transform', 'none');
	await page.keyboard.up('Space');
	await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
	await page.keyboard.press('Tab');
	const menu = page.locator('[data-mobile-menu]');
	const trigger = menu.locator('summary');
	await expect(trigger).toBeFocused();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await expect(menu.getByRole('link').first()).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(trigger).toBeFocused();
	await page.keyboard.press('Enter');
	const links = await menu.getByRole('link').all();
	for (const link of links) {
		await page.keyboard.press('Tab');
		await expect(link).toBeFocused();
	}
	await expect(menu.locator('[data-locale-switcher]')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
