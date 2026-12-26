---
title: Portfolio Site
summary: 'A bilingual Astro portfolio with a printable résumé, an artwork gallery and project pages enriched with GitHub data.'
---

Switching languages keeps visitors on the same page. Someone reading about Flowix in Russian can jump straight to its English description. Each version has a dedicated URL that can travel with a résumé.

One challenge was preventing a flash of light content when opening the site in dark mode. Astro serves HTML in the requested language, and a small script applies the saved theme or system preference before the first paint. Playwright checks the initial frame on page loads and navigation.

The content lives in Markdown. During the build, the site validates each entry and retrieves languages, topics and star counts from GitHub. If the API is unavailable, the pages still build with local descriptions.
