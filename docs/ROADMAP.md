# Roadmap

## Shipped in this branch

- [x] **Collection runner** — run every request in a collection/folder in order.
- [x] **Assertions** — status code, JSON path, and response-time checks with pass/fail details.
- [x] **Run history** — persisted run summaries and per-request results.
- [x] **Request chaining** — extract response values by JSON path and save them to collection environments.
- [x] **Environment placeholders** — use `{{variable}}` in URLs, headers, and bodies during a run.

## Planned features

- [ ] **Postman import/export** — import/export collections as Postman JSON.
- [ ] **Scheduled runs** — cron-based collection runs with run history.
- [ ] **Webhook notifications** — Slack/email/webhook on failed runs.
- [ ] **AI test generator** — generate requests and assertions from a sample response or OpenAPI schema.
- [ ] **AI failure explainer** — explain failed assertions/status codes and suggest fixes.
- [ ] **OpenAPI/Swagger docs** — expose and document the backend API.
- [ ] **Organization activity log** — audit member and collection changes.
- [ ] **Production hardening** — httpOnly cookies, migrations, Redis-backed rate limiting, observability.
- [ ] **Postman-style folders import** — nested folders and request ordering.

## Tests (to be added last)

No automated test suites are included in this branch. Planned coverage:

- [ ] Backend: auth, collection/folder/request CRUD, access control, assertions/extractors, run history, rate limiting.
- [ ] Frontend: route guards, optimistic CRUD, collection variables, runner assertions.
- [ ] E2E: login → organization → collection → request → runner → history.
- [ ] CI: run tests on pull requests to `main`.

Test cases will be written after the remaining feature work is finalized.
