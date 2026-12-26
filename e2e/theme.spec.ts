import type { Page } from '@playwright/test';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '../src/lib/theme';
import { expect, test } from './fixtures';

/**
 * The no-Flash guard (ADR-0003). The observable contract is the DOM:
 * `<html data-theme="light|dark">` plus `color-scheme`, correct on the very
 * first frame.
 *
 * To prove the Theme is settled *before the first paint* rather than by
 * hydration, the offline assertions block every network script: an inline,
 * blocking `<head>` script must still have applied the Theme. If a change moves
 * the Theme back into a bundled/hydrated script, these tests go red.
 */
async function blockPageScripts(page: Page) {
	await page.route('**/*', route =>
		route.request().resourceType() === 'script'
			? route.abort()
			: route.continue()
	);
}

const themeOf = (page: Page) =>
	page.evaluate(
		attribute => document.documentElement.getAttribute(attribute),
		THEME_ATTRIBUTE
	);

const colorSchemeOf = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);

const backgroundColorOf = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.body).backgroundColor);

const transitionDurationOf = (page: Page) =>
	page.evaluate(() => getComputedStyle(document.body).transitionDuration);

/** Perceived brightness of an `rgb(...)` string, for "is it actually dark?". */
function luminance(color: string): number {
	const [r, g, b] = color.match(/\d+/g)!.map(Number);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test.describe('a stored Theme is applied before the first paint', () => {
	test('a dark preference survives a reload without a Flash', async ({
		page,
		seedLocalStorage,
	}) => {
		await seedLocalStorage({ [THEME_STORAGE_KEY]: 'dark' });
		await blockPageScripts(page);

		await page.goto('/');

		expect(await themeOf(page)).toBe('dark');
		expect(await colorSchemeOf(page)).toBe('dark');
	});

	test('a light preference survives a reload without a Flash', async ({
		page,
		seedLocalStorage,
	}) => {
		await seedLocalStorage({ [THEME_STORAGE_KEY]: 'light' });
		await blockPageScripts(page);

		await page.goto('/');

		expect(await themeOf(page)).toBe('light');
		expect(await colorSchemeOf(page)).toBe('light');
	});
});

test.describe('with no stored Theme the OS preference decides', () => {
	test.describe('prefers-color-scheme: dark', () => {
		test.use({ colorScheme: 'dark' });

		test('a first visit is dark before the first paint', async ({ page }) => {
			await blockPageScripts(page);

			await page.goto('/');

			expect(await themeOf(page)).toBe('dark');
			expect(await colorSchemeOf(page)).toBe('dark');
		});
	});

	test.describe('prefers-color-scheme: light', () => {
		test.use({ colorScheme: 'light' });

		test('a first visit is light before the first paint', async ({ page }) => {
			await blockPageScripts(page);

			await page.goto('/');

			expect(await themeOf(page)).toBe('light');
			expect(await colorSchemeOf(page)).toBe('light');
		});
	});
});

test.describe('the Theme drives what is painted, not just the attribute', () => {
	test('dark and light render visibly different, correctly ordered colors', async ({
		page,
	}) => {
		await blockPageScripts(page);
		await page.goto('/');
		const light = await backgroundColorOf(page);

		await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
			THEME_STORAGE_KEY,
			'dark',
		] as const);
		await page.reload();
		const dark = await backgroundColorOf(page);

		expect(dark).not.toBe(light);
		expect(luminance(dark)).toBeLessThan(luminance(light));
	});
});

test.describe('color transitions are gated until the Theme is settled', () => {
	test('the first paint does not animate color', async ({ page }) => {
		await blockPageScripts(page);

		await page.goto('/');

		// `.theme-ready` is added by a bundled script, so blocking scripts leaves
		// the page in its pre-ready state: nothing may animate.
		expect(await transitionDurationOf(page)).toBe('0s');
	});

	test('after load, color transitions are enabled', async ({ page }) => {
		await page.goto('/');

		expect(await transitionDurationOf(page)).not.toBe('0s');
	});
});

test.describe('the Theme transition is synchronized', () => {
	test('the background, shell, and controls share one duration and easing', async ({
		page,
	}) => {
		await page.goto('/');
		await page.waitForSelector('html.theme-ready');

		const styles = await page.evaluate(() => {
			const read = (selector: string) => {
				const style = getComputedStyle(document.querySelector(selector)!);
				const properties = style.transitionProperty.split(', ');
				const normalize = (value: string) => {
					const values = value.split(', ');
					const theme = properties.flatMap((property, i) =>
						property === 'transform' || property === 'box-shadow'
							? []
							: [values[i % values.length]]
					);
					return [...new Set(theme)].sort();
				};
				return {
					durations: normalize(style.transitionDuration),
					easings: normalize(style.transitionTimingFunction),
				};
			};

			return {
				body: read('body'),
				header: read('header'),
				footer: read('footer'),
				toggle: read('[data-theme-toggle]'),
				edgeFade: read('[data-edge-fade]'),
			};
		});

		expect(styles.body.durations).toEqual(['0.3s']);
		expect(styles.body.easings).toEqual(['ease']);

		for (const target of Object.values(styles)) {
			expect(target.durations).toEqual(styles.body.durations);
			expect(target.easings).toEqual(styles.body.easings);
		}
	});

	test('the gallery edge fade tracks the background while the Theme changes', async ({
		page,
	}) => {
		await page.goto('/');
		await page.waitForSelector('html.theme-ready');

		// Slow the transition down so the mid-state is observable.
		await page.addStyleTag({
			content: `html.theme-ready body,
				html.theme-ready [data-edge-fade] {
					transition-duration: 1s !important;
					transition-timing-function: ease !important;
				}`,
		});

		await page.getByRole('button', { name: /dark theme|тёмную тему/i }).click();
		await page.waitForTimeout(400);

		const colors = await page.evaluate(() => ({
			body: getComputedStyle(document.body).backgroundColor,
			fade: getComputedStyle(document.querySelector('[data-edge-fade]')!)
				.backgroundColor,
		}));

		expect(colors.fade).toBe(colors.body);
	});
});

test.describe('the ThemeToggle', () => {
	test('persists the Theme across reload and client-side navigation', async ({
		page,
	}) => {
		await page.goto('/');
		expect(await themeOf(page)).toBe('light');

		await page.getByRole('button', { name: /dark theme|тёмную тему/i }).click();
		expect(await themeOf(page)).toBe('dark');
		expect(
			await page.evaluate(key => localStorage.getItem(key), THEME_STORAGE_KEY)
		).toBe('dark');

		await page.reload();
		expect(await themeOf(page)).toBe('dark');

		await page.locator('header nav a[href$="/arts"]').first().click();
		await page.waitForURL('**/arts');
		expect(await themeOf(page)).toBe('dark');
	});
});

for (const delay of [0, 100])
	test(`mobile menu paints the current Theme immediately and transitions while open (delay ${delay}ms)`, async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.goto('/');
		await page.waitForSelector('html.theme-ready');
		const menu = page.locator('[data-mobile-menu]');
		// A previously painted panel can retain the old Theme while collapsed.
		await menu.locator('summary').click();
		await menu.locator('summary').click();
		const first = await menu.evaluate(async (element, delay) => {
			document.querySelector<HTMLElement>('[data-theme-toggle]')!.click();
			if (delay) await new Promise(resolve => setTimeout(resolve, delay));
			element.querySelector('summary')!.click();
			await new Promise(requestAnimationFrame);
			return Array.from(element.querySelectorAll('div, a'), node => {
				const style = getComputedStyle(node);
				return [style.backgroundColor, style.color, style.borderTopColor];
			});
		}, delay);
		await menu.evaluate(node =>
			Promise.allSettled(
				node
					.getAnimations({ subtree: true })
					.map(animation => animation.finished)
			)
		);
		expect(first).toEqual(
			await menu.locator('div, a').evaluateAll(nodes =>
				nodes.map(node => {
					const style = getComputedStyle(node);
					return [style.backgroundColor, style.color, style.borderTopColor];
				})
			)
		);
		const durations = await page.evaluate(() => {
			document.querySelector<HTMLElement>('[data-theme-toggle]')!.click();
			return ['header', '[data-mobile-menu] > div'].map(
				selector =>
					document
						.querySelector(selector)!
						.getAnimations()
						.find(
							a =>
								a instanceof CSSTransition &&
								a.transitionProperty === 'background-color'
						)
						?.effect?.getTiming().duration
			);
		});
		await expect(menu).toHaveAttribute('open', '');
		expect(durations).toEqual([300, 300]);
	});

test('the open mobile menu switches Theme instantly with reduced motion', async ({
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/');
	await page.locator('[data-mobile-menu-trigger]').click();
	const panel = page.locator('[data-mobile-menu] > div');
	const background = await panel.evaluate(
		node => getComputedStyle(node).backgroundColor
	);
	await page.locator('[data-theme-toggle]').click();
	await expect(panel).toBeVisible();
	expect(
		await panel.evaluate(node => getComputedStyle(node).backgroundColor)
	).not.toBe(background);
	expect(
		await panel.evaluate(node => node.getAnimations({ subtree: true }).length)
	).toBe(0);
});
