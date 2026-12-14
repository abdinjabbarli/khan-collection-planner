Sources checked 2026-12-14 by Otto (agent-builder run).

# Tess (qa-engineer) — notes

- Playwright: test user-visible behaviour; prefer role-based locators like `getByRole('button', { name })` over CSS/XPath. [fetched] https://playwright.dev/docs/best-practices
- Use web-first assertions (`await expect(locator).toBeVisible()`), not `expect(await locator.isVisible())`. [fetched] https://playwright.dev/docs/best-practices
- Don't test third-party servers; stub them with `page.route(...).fulfill(...)`. [fetched] https://playwright.dev/docs/best-practices
- Each test should be isolated (own storage, cookies). [fetched] https://playwright.dev/docs/best-practices
- Vitest: clear/restore mocks between tests; `vi.mock` is hoisted above imports; `vi.stubEnv` + `unstubEnvs` resets `import.meta.env` between tests. [fetched] https://vitest.dev/guide/mocking
- Acceptance-relevant API facts: GitHub contents PUT may return 409/422; Supabase default SMTP only delivers to org team members. [fetched] https://docs.github.com/en/rest/repos/contents , https://supabase.com/docs/guides/auth/auth-smtp
