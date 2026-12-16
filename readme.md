# API Testing Web

A full-stack, Docker-first API testing workspace. Create organizations, group requests into collections and folders, send HTTP requests, and inspect responses — a small Postman-style tool built with React, Express, Prisma, and PostgreSQL.

![PR Checker](https://github.com/yadavritik467/api-testing-web/actions/workflows/pr-checker.yml/badge.svg?branch=main)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

> **Frontend on GitHub Pages, API via local Docker + Dev Tunnel.** The deployed frontend is at https://yadavritik467.github.io/api-testing-web/ and talks to the backend at https://5pvg3xhk-4500.inc1.devtunnels.ms. Start the backend with Docker and keep the tunnel active. If the API cannot be reached within 5 seconds, the app shows a **“Backend server is off”** modal with a retry button.

---

## Features

- **Authentication** — signup, login, JWT access tokens with a token-version check, proactive refresh 15 minutes before expiry, and automatic logout on expired/invalid sessions.
- **Organizations** — create organizations, invite existing or new users by email, and switch between `My Workspace` and organization workspaces.
- **Role-based access** — `OWNER`, `ADMIN`, and `MEMBER`; only owners/admins can add members. Collections are accessible to their owner or members of the organization.
- **Collections, folders, and requests** — create, rename on `Enter`, and delete with cascade cleanup. Data is loaded from the backend and updated optimistically in the UI.
- **Request builder** — `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`, with params, headers, raw JSON body, form-data fields, and file uploads.
- **Per-collection variables** — global headers and environment variables are stored per collection; edits appear instantly and are persisted to PostgreSQL with a short debounce.
- **Response viewer** — status, elapsed time, and a scrollable JSON response panel.
- **Collection runner** — run every request in a collection in order, evaluate assertions, and save the run history.
- **Assertions** — status code, JSON path, and response-time checks with pass/fail details.
- **Request chaining** — extract values from responses by JSON path into collection environments and use them as `{{variable}}` in later requests.
- **Run history** — persisted summaries and per-request results for the last 20 runs.
- **Backend health gate** — checks the API on load with a 5-second timeout and shows a retry modal when the server or Dev Tunnel is unavailable.
- **Reusable backend error handling** — `asyncHandler`, `HttpError`, centralized error middleware, and Prisma error-to-HTTP mapping.
- **Rate limiting** — 300 requests / 15 min per IP for `/api`, and 10 requests / 15 min for login/signup.
- **Docker-first workflow** — `docker compose up --build` installs dependencies, generates the Prisma client, pushes the schema, seeds demo data, and starts both apps.
- **CI** — GitHub Actions PR checks run format, lint, and build for whichever side (frontend/backend) changed.

---

## Tech Stack

| Layer        | Technology                                                                 |
| ------------ | -------------------------------------------------------------------------- |
| Frontend     | React 18, TypeScript, Vite, Tailwind CSS, React Router, Axios, Monaco Editor |
| Backend      | Node.js 20, TypeScript, Express 5, Prisma 6                                |
| Database     | PostgreSQL 16                                                              |
| Auth         | JWT, bcrypt, token versioning                                              |
| Reliability  | Central error handling, Prisma error mapping, rate limiting                |
| Tooling      | Docker Compose, ESLint, Prettier, GitHub Actions                           |

---

## Quick Start

### Prerequisites

- Docker Desktop / Docker Engine with Compose v2
- Ports `5174`, `4500`, and `5432` free

### Run

```bash
git clone https://github.com/yadavritik467/api-testing-web.git
cd api-testing-web
docker compose up --build
```

Services:

| Service   | URL                        |
| --------- | -------------------------- |
| Frontend  | http://localhost:5174      |
| Backend   | http://localhost:4500      |
| Postgres  | `localhost:5432`           |

### Deployed Frontend

| Item                    | URL                                                  |
| ----------------------- | ---------------------------------------------------- |
| Frontend (GitHub Pages) | https://yadavritik467.github.io/api-testing-web/     |
| Backend (Dev Tunnel)    | https://5pvg3xhk-4500.inc1.devtunnels.ms             |

The Pages build points to the Dev Tunnel backend. Run the backend locally, expose port `4500` with Dev Tunnel, and keep the tunnel active.

If the tunnel URL changes, update:

- `frontend/src/environments/environments.ts`
- `VITE_API_URL` in `.github/workflows/frontend-deployment.yml`

The backend CORS allowlist already includes `https://yadavritik467.github.io`.

### Demo Account

```text
Email:    demo@example.com
Password: Password@123
```

The seed also creates a sample collection, folders, requests, and environments.

### Stop / Reset

```bash
# stop containers (data is kept)
docker compose down

# stop and delete the Postgres volume (all data is lost)
docker compose down -v
```

### Troubleshooting

- **Docker Desktop on Linux:** if the project is outside your home directory (for example `/media/...`), add that path under **Settings → Resources → File sharing**.
- **Backend code changes:** the dev container runs `nodemon --legacy-watch` with polling, so it restarts on file changes even on network/NTFS mounts.
- **Fresh clone fails to build:** make sure ports are free and run `docker compose down -v` once. Do not use `-v` if you want to keep data.

---

## Architecture

```mermaid
flowchart LR
  Browser["React + Vite\n:5174"] -->|"REST /api/v1"| API["Express API\n:4500"]
  API --> Auth["requireAuth\nJWT + tokenVersion"]
  API --> Limit["Rate limiter"]
  API --> Services["Service layer"]
  Services --> Prisma["Prisma Client"]
  Prisma --> DB[("PostgreSQL 16")]
```

The backend follows a route → service → Prisma split:

- `routes/` only maps HTTP paths, middleware, and handlers.
- `services/` contains business logic and database access.
- `middleware/` contains auth, rate limiting, and the central error handler.
- `errors/` contains `asyncHandler`, `HttpError`, and Prisma error mapping.
- `utils/` contains logging, token/password helpers, response helpers, and collection access checks.

---

## Data Model

```mermaid
erDiagram
  User ||--o{ Organization : owns
  User ||--o{ OrganizationMember : joins
  Organization ||--o{ OrganizationMember : has
  Organization ||--o{ Collection : contains
  User ||--o{ Collection : owns
  Collection ||--o{ Folder : contains
  Folder ||--o{ Request : contains
  Request ||--o{ KeyValue : has
  Collection ||--o{ CollectionVariable : has

  User {
    string id PK
    string name
    string email
    string password
    int tokenVersion
  }
  Organization {
    string id PK
    string name
    string ownerId FK
  }
  Collection {
    int id PK
    string name
    string userId FK
    string organizationId FK
  }
  Folder {
    int id PK
    string name
    int collectionId FK
  }
  Request {
    int id PK
    string name
    enum method
    string url
    int folderId FK
  }
  CollectionVariable {
    int id PK
    enum scope
    string key
    string value
    boolean enabled
  }
```

- Deleting a collection cascades to folders → requests → request key-values.
- Deleting a folder cascades to requests → request key-values.
- Deleting an organization sets `Collection.organizationId` to `NULL`; collections are not deleted.

---

## API Overview

All protected endpoints require:

```http
Authorization: Bearer <token>
```

Responses use a consistent envelope:

```json
{ "success": true, "message": "Collections fetched", "collections": [] }
```

| Method | Endpoint | Description |
| ------ | -------- | ----------- |
| `GET` | `/` | Health check |
| `POST` | `/api/v1/srop-signup` | Create account (public) |
| `POST` | `/api/v1/srop-login` | Login (public) |
| `POST` | `/api/v1/refresh-token` | Issue a fresh token |
| `POST` | `/api/v1/logout` | Invalidate existing tokens |
| `GET` | `/api/v1/organizations` | Organizations joined by the user |
| `POST` | `/api/v1/organizations` | Create organization |
| `GET` | `/api/v1/organizations/:id` | Organization details |
| `GET` | `/api/v1/organizations/:id/members` | List members |
| `POST` | `/api/v1/organizations/:id/members` | Add member by email |
| `GET` | `/api/v1/collections?organizationId=` | Collections for a workspace |
| `POST` | `/api/v1/collections` | Create collection + default folder/request |
| `PATCH` | `/api/v1/collections/:id` | Rename collection |
| `DELETE` | `/api/v1/collections/:id` | Delete collection (cascade) |
| `GET` | `/api/v1/collections/:id/variables` | Headers + environments |
| `PUT` | `/api/v1/collections/:id/variables` | Replace headers + environments |
| `POST` | `/api/v1/collections/:id/runs` | Save a collection run + results |
| `GET` | `/api/v1/collections/:id/runs` | Run history (latest 20) |
| `POST` | `/api/v1/folders` | Create folder |
| `PATCH` | `/api/v1/folders/:id` | Rename folder |
| `DELETE` | `/api/v1/folders/:id` | Delete folder (cascade) |
| `POST` | `/api/v1/requests` | Create request |
| `PATCH` | `/api/v1/requests/:id` | Update name/method/URL/body/items/assertions/extractors |
| `DELETE` | `/api/v1/requests/:id` | Delete request |
| `GET` | `/api/v1/environments` | Seeded environments |

Collection queries are workspace-scoped: passing `organizationId` returns that organization's collections (members only); omitting it returns the current user's `My Workspace` collections.

---

## Project Structure

```text
api-testing-web/
├── backend/
│   ├── prisma/
│   │   ├── schema/          # split Prisma schema files
│   │   └── seed.ts
│   ├── src/
│   │   ├── db/              # Prisma client + connection retry
│   │   ├── errors/          # asyncHandler, HttpError, Prisma mapping
│   │   ├── middleware/      # auth, rate limit, error handler
│   │   ├── routes/          # thin route definitions
│   │   ├── services/        # business logic + handlers
│   │   └── utils/           # logging, security, response helpers
│   └── Dockerfile
├── frontend/
│   └── src/
│       ├── api/             # typed API clients
│       ├── components/      # route guards, error boundary
│       ├── context/         # auth + request builder state
│       ├── hooks/           # collection variables sync
│       ├── layouts/         # sidebar, auth layout, app shell
│       ├── pages/           # login, signup, requests, collection runner
│       ├── types/           # runner assertion/extractor types
│       └── ui/              # reusable form primitives
└── docker-compose.yml
```

---

## Engineering Notes

- **Token versioning:** logout increments `User.tokenVersion`; the auth middleware rejects any token with an older version.
- **Proactive refresh:** the frontend schedules a refresh 15 minutes before expiry and clears the session immediately when a token is expired or rejected.
- **Optimistic UI:** collections, folders, requests, and collection variables update locally first, then sync to the API; failed writes roll back or reload.
- **Request persistence:** method, URL, body, body mode, headers, params, form-data, assertions, and extractors are saved per request with a debounced PATCH.
- **Runner execution:** assertions and extraction run in the browser (no server-side SSRF surface); run summaries/results are persisted through the API.
- **Workspace scoping:** `sessionStorage` stores the selected organization. `My Workspace` clears it and loads only personal collections.
- **Cascade deletes:** enforced with Prisma/PostgreSQL foreign keys.
- **Error handling:** services throw `HttpError`; `asyncHandler` forwards failures to one error middleware. Prisma error codes map to safe HTTP responses.
- **Rate limiting:** applied globally to `/api` and more strictly to login/signup.
- **Docker hot reload:** the backend dev container uses `nodemon --legacy-watch` polling so it also works on NTFS/virtiofs mounts.

---

## CI

`PR Checker` runs on pull requests targeting `main`. It detects changed paths and runs:

- Frontend: `npm run format:check`, `npm run lint`, `npm run build`
- Backend: `npm run format:check`, `npm run lint`, `npm run build`

Automated test suites are not included yet — see the roadmap.

---

## Collection Runner & Request Chaining

1. Open a request and configure assertions/extractors in the **Assertions** tab.
2. Hover a collection in the sidebar and click the **Play** icon.
3. The runner executes requests in order, resolves `{{variable}}` placeholders from enabled collection environments, evaluates assertions, and saves the run.
4. Extracted response values are written back to collection environments and can be used by later requests.
5. Results and the last 20 runs are stored in PostgreSQL and shown on the runner page.

Assertion examples:

- Status equals `200`
- JSON path `data.user.id` exists
- Response time less than `500` ms

---

## Current Limitations & Roadmap

Known limitations:

- The backend is not hosted; the GitHub Pages frontend depends on a running local backend exposed through the Dev Tunnel.
- The Dev Tunnel URL is configured in the frontend build; update it if the tunnel URL changes.
- No automated unit/integration/E2E tests yet.
- The auth token is stored in `localStorage` in this dev build; a production version should use httpOnly cookies with CSRF protection.
- Rate limiting is in-memory (single backend instance).
- The dev setup uses `prisma db push`; production deployments should use Prisma migrations.
- Requests are executed from the browser, so browser CORS rules apply.

Roadmap: see [docs/ROADMAP.md](docs/ROADMAP.md).

Shipped in the current branch:

- Collection runner with status/JSON-path/response-time assertions and run history.
- Request chaining via response extractors and collection environment variables.
- Per-request persistence for method, URL, body, headers, params, form data, assertions, and extractors.

Planned next:

- Postman collection import/export.
- AI test generator and failure explainer.
- Scheduled runs and webhook notifications.
- Backend/frontend/E2E test suites (to be added last).
- Redis-backed rate limiting and organization audit logs.

---

## License

Personal learning and portfolio project.
