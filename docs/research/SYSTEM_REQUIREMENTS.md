# Inboxly — System Requirements Specification

> Companion to the technical documentation in [README.md](README.md). Terms
> follow the nomenclature in its Table 1.1. Versions are taken from the
> committed lockfiles (`backend/package-lock.json`, `frontend/package-lock.json`)
> at commit `9259a4c`, 18 October 2026.

---

## Contents

1. [Scope](#1-scope)
2. [System overview](#2-system-overview)
3. [Hardware requirements](#3-hardware-requirements)
4. [Software requirements](#4-software-requirements)
5. [Technology stack](#5-technology-stack)
6. [External services and accounts](#6-external-services-and-accounts)
7. [Network and port requirements](#7-network-and-port-requirements)
8. [Functional requirements](#8-functional-requirements)
9. [Non-functional requirements](#9-non-functional-requirements)
10. [Configuration requirements (environment variables)](#10-configuration-requirements)
11. [Constraints and assumptions](#11-constraints-and-assumptions)
12. [Installation and verification procedure](#12-installation-and-verification-procedure)

---

<a id="1-scope"></a>
## 1. Scope

This document specifies the hardware, software, technology stack, external
services, configuration and functional and non-functional requirements needed
to **develop**, **deploy** and **use** Inboxly, a multi-tenant WhatsApp Business
messaging platform with an integrated CRM, Workflow engine, AI Agent, Public API
and Node.js SDK.

It covers four environments:

**TABLE 1.1 — Environments covered**

| Environment | Purpose |
|---|---|
| Development | A team member's machine running the backend, Workers and frontend locally |
| Production server | The hosted Node.js process running the API, the eight Workers and the built frontend |
| Client (browser) | The machine a Member uses to open the dashboard |
| SDK consumer | An external Node.js application that calls the Public API through the `inboxly` package |

---

<a id="2-system-overview"></a>
## 2. System overview

Three-tier architecture:

**TABLE 2.1 — Tiers**

| Tier | Components |
|---|---|
| Presentation | React 18 Single-Page Application (built with Vite 7) |
| Application | Node.js 22 + Express 5 REST server (431 route handlers) and 8 BullMQ Workers |
| Data | PostgreSQL (86 Prisma models) and Redis (Queues, rate-limit counters, locks, pub/sub) |

External dependencies: Meta WhatsApp Business Cloud API, Google Gemini, an SMTP
server and Razorpay.

---

<a id="3-hardware-requirements"></a>
## 3. Hardware requirements

### 3.1 Development machine

**TABLE 3.1 — Development hardware**

| Component | Minimum | Recommended |
|---|---|---|
| Processor | 64-bit dual-core, 2.0 GHz (x86-64 or ARM64) | Quad-core, 2.5 GHz or faster |
| RAM | 8 GB | 16 GB (API, Workers, Vite dev server, browser and optional local PostgreSQL/Redis together) |
| Free disk space | 5 GB (source, `node_modules` ≈ 1.5 GB for backend + frontend, build output) | 10 GB SSD |
| Display | 1366 × 768 | 1920 × 1080 |
| Network | Broadband internet (Meta, Gemini, Supabase and Upstash are cloud services) | Stable connection ≥ 10 Mbit/s |

### 3.2 Production server

The reference deployment runs on a single Render web service. Requirements for
a self-hosted equivalent:

**TABLE 3.2 — Server hardware**

| Component | Minimum (single process: API + Workers) | Recommended (API and Workers split) |
|---|---|---|
| vCPU | 1 vCPU | 2 vCPU for the API + 1 vCPU for Workers |
| RAM | 1 GB | 2 GB for the API + 1 GB for Workers |
| Disk | 2 GB (application, logs; media goes to object storage or the database) | 10 GB SSD |
| Network | Public HTTPS endpoint reachable by Meta (required for Inbound Webhooks) | Same, behind a TLS-terminating proxy or load balancer |

### 3.3 Data services

**TABLE 3.3 — Database and cache sizing**

| Service | Minimum | Notes |
|---|---|---|
| PostgreSQL | 1 shared vCPU, 1 GB RAM, 500 MB storage (Supabase free tier) | Storage grows with Messages and Recipients; use a connection pooler (port 6543) |
| Redis | 256 MB, TLS (Upstash free tier) | Holds Queue Jobs, rate-limit counters, locks and pub/sub channels; completed Jobs are trimmed (`removeOnComplete`) |

### 3.4 Client machine (dashboard user)

**TABLE 3.4 — Client hardware**

| Component | Minimum |
|---|---|
| Device | Any desktop, laptop or tablet able to run a current browser; the dashboard is responsive down to phone width |
| RAM | 4 GB |
| Display | 1280 × 720 recommended for the inbox and pipeline views |
| Network | Internet connection; initial download ≈ 80 KB of compressed JavaScript for the first screen, with the rest loaded on demand |

### 3.5 SDK consumer

Any machine that runs Node.js 20.3 or newer. The SDK has **no dependencies** and
an unpacked size of 47.3 kB.

---

<a id="4-software-requirements"></a>
## 4. Software requirements

### 4.1 Development

**TABLE 4.1 — Development software**

| Software | Version | Purpose |
|---|---|---|
| Operating system | Windows 10/11, macOS 12+, or a Linux distribution (Ubuntu 22.04+) | Any OS that runs Node.js 22 |
| Node.js | **22.x** (`.nvmrc` = 22; backend `engines`: `>=22 <23`, frontend: `>=22.12 <23`) | Runtime for backend, Workers, frontend tooling |
| npm | 10.x (bundled with Node.js 22) | Package installation |
| Git | 2.40+ | Version control |
| PostgreSQL | Managed Supabase project, or a local PostgreSQL 14+ | Database |
| Redis | Managed Upstash database, or a local Redis 6.2+ | Queues, locks, rate limits, pub/sub |
| Code editor | Visual Studio Code (recommended) or any editor | Development |
| Web browser | Current Chrome, Edge, Firefox or Safari | Testing the SPA |
| HTTP client (optional) | curl or Postman | Exercising the REST and Public APIs |
| Tunnel (optional) | `cloudflared` | Exposing a local server to Meta for webhook testing (`npm run tunnel`) |

### 4.2 Production server

**TABLE 4.2 — Server software**

| Software | Version |
|---|---|
| Operating system | Linux (the Render runtime), or any OS supported by Node.js 22 |
| Node.js | 22.x |
| TLS | HTTPS is mandatory: Meta delivers Inbound Webhooks only to `https://` URLs |
| Process mode | `npm run start:prod` (API + Workers), or `npm start` on a web process with `RUN_WORKERS=false` plus `npm run start:worker` on a second process |

### 4.3 Client

**TABLE 4.3 — Browser requirements**

| Requirement | Reason |
|---|---|
| Current Chrome, Edge, Firefox or Safari (last two major versions) | ES2020+ JavaScript produced by Vite 7 |
| `EventSource` (Server-Sent Events) support | Real-time inbox and Campaign updates |
| JavaScript and `localStorage` enabled | SPA execution and session storage |

### 4.4 SDK consumer

**TABLE 4.4 — SDK requirements**

| Requirement | Value |
|---|---|
| Node.js | ≥ 20.3 (uses built-in `fetch`, `FormData`, `Blob`, `AbortSignal.any`) |
| Module system | ES modules (`import`); CommonJS via dynamic `import()` |
| Installation | `npm install inboxly` |
| Credential | An Inboxly API Key with the required Scopes |

---

<a id="5-technology-stack"></a>
## 5. Technology stack

**TABLE 5.1 — Backend**

| Technology | Version | Role |
|---|---|---|
| Node.js | 22 LTS | Runtime |
| Express | 5.2.1 | HTTP framework and middleware chain |
| Zod | 3.25.76 | Request and environment validation |
| Prisma (ORM + CLI) | 5.22.0 | Data access and migrations |
| `@prisma/adapter-pg` / `pg` | 5.22 / 8.22.0 | PostgreSQL driver adapter |
| BullMQ | 5.76.6 | Job Queues and Workers |
| ioredis | 5.10.1 | Redis client |
| jsonwebtoken | 9.0.3 | Access and refresh JWTs |
| bcryptjs | 2.4.3 | Password hashing (cost 12) |
| Passport + passport-google-oauth20 | 0.7.0 + 2.0.0 | Google sign-in |
| `@google/genai` | 2.10.0 | Gemini generation and embeddings |
| Nodemailer | 9.0.1 | SMTP email |
| Multer | 2.4.0 | Multipart uploads |
| csv-parse | 5.6.0 | CSV import |
| pdf-parse / mammoth | 2.4.5 / 1.12.1 | PDF and DOCX text extraction for the knowledge base |
| axios | 1.18.1 | HTTP client for the Meta Graph API |
| Razorpay SDK | 2.9.8 | Payments |
| Node.js `crypto` | built-in | AES-256-GCM, HMAC-SHA256, SHA-256 |
| `node:test` | built-in | Test runner |

**TABLE 5.2 — Frontend**

| Technology | Version | Role |
|---|---|---|
| React / React DOM | 18.3.1 | UI library |
| Vite | 7.3.6 | Dev server and production bundler |
| `@vitejs/plugin-react` | 5.2.0 | JSX transform, fast refresh |
| Recharts | 3.8.1 | Charts |
| lucide-react | 0.460.0 | Icon set |
| CSS | custom (no UI framework) | Styling with design tokens |

**TABLE 5.3 — Data and infrastructure**

| Technology | Role |
|---|---|
| PostgreSQL (Supabase) | System of record; transaction pooler on port 6543, session pooler on 5432 for migrations |
| Redis (Upstash) | Queue storage, rate-limit counters, distributed locks, pub/sub for SSE |
| Render | Hosts the Node.js web service; builds the frontend into `frontend/dist` during deploy |
| npm registry | Distributes the `inboxly` SDK |
| GitHub | Source repository |

**TABLE 5.4 — Background Queues**

| Queue | Worker | Retry policy | Purpose |
|---|---|---|---|
| `webhooks` | `webhook.worker.js` | 8 attempts, exponential from 5 s | Process Inbound Webhooks in per-Contact order |
| `campaigns` | `campaign.worker.js` | 3 attempts, exponential from 5 s | Dispatch Campaigns (≥ 250 ms between sends) |
| `workflows` | `workflow.worker.js` | 3 attempts, exponential from 10 s | Execute and resume Workflow Runs |
| `emails` | `email.worker.js` | 3 attempts, exponential from 3 s | Verification, invitation and notification emails |
| `email-campaigns` | `emailCampaign.worker.js` | 3 attempts, exponential from 5 s | Deliver Email Campaigns |
| `outgoing-webhooks` | `outgoingWebhook.worker.js` | Fixed backoff schedule | Deliver Outgoing Webhooks |
| `billing` | `billing.worker.js` | 3 attempts, exponential from 5 s | Daily Plan and add-on renewals |
| `agent` | `agent.worker.js` | 2 attempts, exponential from 30 s | Autonomous CRM agent |

---

<a id="6-external-services-and-accounts"></a>
## 6. External services and accounts

**TABLE 6.1 — External services**

| Service | Required for | Requirement |
|---|---|---|
| Meta WhatsApp Business Platform | Sending and receiving WhatsApp Messages, Template review | Meta developer app with WhatsApp, a WhatsApp Business Account, a system-user access token, an app secret (signature verification) and a webhook verify token |
| Google Gemini API | AI Agent, email rewrite, Template drafting, embeddings | API key; models `gemini-flash-latest` and `gemini-embedding-001`. Optional: without it, AI features fall back to deterministic behaviour |
| SMTP server (Gmail) | Verification, invitation and Email Campaign delivery | SMTP host, user, app password; Gmail allows ≈ 500 emails/day |
| Google Cloud OAuth client | "Sign in with Google" | Client ID and secret (placeholders disable it) |
| Razorpay | Wallet top-ups and subscriptions | Key ID, key secret, webhook secret |
| Supabase | Managed PostgreSQL | Project with pooled and direct connection strings |
| Upstash | Managed Redis | TLS (`rediss://`) connection URL |
| Render | Hosting | Web service connected to the GitHub repository |
| npm | SDK publication | Account with two-factor authentication |

---

<a id="7-network-and-port-requirements"></a>
## 7. Network and port requirements

**TABLE 7.1 — Ports and endpoints**

| Port / endpoint | Direction | Purpose |
|---|---|---|
| 4000/TCP (default `PORT`) | Inbound | Express API (development); behind HTTPS 443 in production |
| 5173/TCP | Inbound (local only) | Vite dev server; proxies `/api` to port 4000 |
| 443/TCP | Inbound | Production HTTPS for browsers, SDK clients and Meta Inbound Webhooks |
| `POST /api/v1/webhook/meta` | Inbound from Meta | Inbound Webhooks (HMAC-SHA256 verified) |
| 6543/TCP, 5432/TCP | Outbound | PostgreSQL pooled / direct connections (TLS) |
| 6379/TCP (TLS) | Outbound | Redis |
| 587/TCP (default `SMTP_PORT`) | Outbound | SMTP with STARTTLS |
| `graph.facebook.com` 443 | Outbound | Meta Graph API |
| `generativelanguage.googleapis.com` 443 | Outbound | Gemini API |
| `api.razorpay.com` 443 | Outbound | Payments |
| `GET /api/v1/health`, `GET /api/v1/health/ready` | Inbound | Liveness and readiness probes |

---

<a id="8-functional-requirements"></a>
## 8. Functional requirements

Module numbers match Section 9 of [README.md](README.md).

**TABLE 8.1 — Functional requirements**

| ID | Module | Requirement |
|---|---|---|
| FR-1.1 | M1 | The system shall register Users with email verification and authenticate them with email/password or Google OAuth. |
| FR-1.2 | M1 | The system shall issue a 15-minute access JWT and a 7-day refresh token, rotating the refresh token on each use. |
| FR-1.3 | M1 | The system shall enforce the roles `VIEWER`, `AGENT`, `CLIENT` (Member) and `ADMIN` on every Workspace route. |
| FR-2.1 | M2 | The system shall scope every business record and query to one Workspace. |
| FR-2.2 | M2 | The system shall encrypt stored third-party credentials with AES-256-GCM. |
| FR-2.3 | M2 | The system shall let an ADMIN invite Members by expiring invitation links. |
| FR-3.1 | M3 | The system shall connect WhatsApp Numbers and create, submit, sync, duplicate and delete Templates. |
| FR-4.1 | M4 | The system shall reject any Inbound Webhook whose HMAC-SHA256 signature does not match the raw body. |
| FR-4.2 | M4 | The system shall process Inbound Webhooks asynchronously and in order per Contact. |
| FR-4.3 | M4 | The system shall apply the inbound chain in order: opt-in, Opt-out, Campaign-reply-to-Lead, open Workflow Run, keyword/welcome/away rules, Workflow Triggers, AI Agent. |
| FR-5.1 | M5 | The system shall refuse free-form Messages outside the 24-hour Customer Service Window and allow Templates. |
| FR-5.2 | M5 | The system shall push Workspace changes to open dashboards over Server-Sent Events. |
| FR-6.1 | M6 | The system shall require a name and a phone number or email for every Contact and normalise phone numbers to E.164. |
| FR-6.2 | M6 | The system shall import and export Contacts as CSV (≤ 10 MB) and manage Segments. |
| FR-6.3 | M6 | The system shall record `STOP`/`UNSUBSCRIBE` as an Opt-out and never message an opted-out Contact. |
| FR-7.1 | M7 | The system shall estimate a Campaign's cost before launch and charge it once. |
| FR-7.2 | M7 | The system shall dispatch Campaigns with at least 250 ms between sends per Worker and claim each Recipient atomically. |
| FR-7.3 | M7 | The system shall support schedule, pause, resume and cancel, and recover Campaigns interrupted by a restart. |
| FR-8.1 | M8 | The system shall compose, preview, test-send, send and schedule Email Campaigns. |
| FR-9.1 | M9 | The system shall validate and execute Workflows of one Trigger and at most 20 Actions. |
| FR-9.2 | M9 | The system shall persist Workflow Runs and resume them after delays, customer replies or Worker failure without repeating a send. |
| FR-10.1 | M10 | The system shall answer inbound Messages with the AI Agent using retrieved Workspace knowledge when no other automation applies. |
| FR-10.2 | M10 | The system shall fall back deterministically when the LLM or embedding provider is unavailable. |
| FR-11.1 | M11 | The system shall manage Leads, Deals (six stages with history) and Tasks, and convert a qualified Lead into a Deal. |
| FR-11.2 | M11 | The system shall create a Lead from a Campaign reply when the Workspace enables it. |
| FR-12.1 | M12 | The system shall meter every outbound Message against the Plan Quota, then the Wallet, and refund rejected sends. |
| FR-13.1 | M13 | The system shall expose 68 Public API endpoints authenticated by hashed, scoped API Keys. |
| FR-13.2 | M13 | The system shall deliver Outgoing Webhooks only to public addresses, with retries. |
| FR-13.3 | M13 | The SDK shall map every Public API endpoint to a function and never retry a non-idempotent request after a server error. |
| FR-14.1 | M14 | The system shall report delivery, read and Campaign statistics per Workspace. |

---

<a id="9-non-functional-requirements"></a>
## 9. Non-functional requirements

**TABLE 9.1 — Non-functional requirements**

| ID | Category | Requirement | How it is met |
|---|---|---|---|
| NFR-1 | Security | Passwords shall never be stored in plain text. | bcrypt, cost 12 |
| NFR-2 | Security | Stored secrets shall be tamper-evident and rotatable. | AES-256-GCM with key IDs |
| NFR-3 | Security | Brute-force and password-spray attempts shall be limited. | Redis fixed-window limiter counting failures per IP and per email |
| NFR-4 | Security | API Keys shall not be recoverable from the database. | Only SHA-256 hashes stored |
| NFR-5 | Security | Outgoing requests shall not reach private networks. | Public-address check on Outgoing Webhook URLs |
| NFR-6 | Reliability | No background Job shall be lost on a transient failure. | All 8 Queues retry with backoff |
| NFR-7 | Reliability | A restart shall not lose or duplicate Campaign sends. | Atomic claims, checkpoints, boot-time recovery |
| NFR-8 | Performance | Campaign throughput shall stay below the Meta Tier-1 limit. | ≤ 240 Messages/min per Worker (96 % of ≈250) |
| NFR-9 | Performance | The first screen shall load without downloading the whole application. | 38 lazy chunks; first load is 21.73 % of the compressed JavaScript |
| NFR-10 | Availability | The service shall expose health and readiness probes. | `/api/v1/health`, `/api/v1/health/ready` |
| NFR-11 | Scalability | Workers shall be separable from the API without code changes. | Coordination only through Redis; `RUN_WORKERS` flag |
| NFR-12 | Maintainability | Request and configuration data shall be schema-validated. | Zod schemas for bodies and environment |
| NFR-13 | Maintainability | Behaviour shall be covered by automated tests. | 965 test cases, 0 failures |
| NFR-14 | Usability | The dashboard shall work on desktop and mobile widths. | Responsive layout with media queries |
| NFR-15 | Compliance | Messaging shall respect WhatsApp policy. | Customer Service Window, approved Templates, Opt-out handling |

---

<a id="10-configuration-requirements"></a>
## 10. Configuration requirements

All variables live in `backend/.env` (template: `backend/.env.example`). The
server validates them with Zod at start-up and refuses to start if a required
one is missing.

**TABLE 10.1 — Environment variables**

| Variable | Required | Purpose |
|---|---|---|
| `NODE_ENV` | Yes | `development` or `production` |
| `PORT` | No (default 4000) | HTTP port |
| `DATABASE_URL` | Yes | PostgreSQL pooled connection (port 6543 on Supabase) |
| `DIRECT_URL` | With Supabase | Direct connection for migrations (port 5432) |
| `REDIS_URL` | Yes | Redis connection (`rediss://` for TLS) |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Yes | Token signing keys, ≥ 32 characters |
| `JWT_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN` | No (15m / 7d) | Token lifetimes |
| `BCRYPT_SALT_ROUNDS` | No (12) | Password hashing cost |
| `ENCRYPTION_KEY` | Yes | 64 hex characters (256-bit AES key) |
| `ADMIN_EMAIL` | Yes | Platform super-admin account |
| `META_APP_ID`, `META_APP_SECRET`, `META_BUSINESS_ID`, `META_WABA_ID`, `META_SYSTEM_USER_TOKEN` | Yes | WhatsApp Cloud API credentials |
| `META_WEBHOOK_VERIFY_TOKEN` | Yes | Inbound Webhook subscription verification |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Yes (placeholders allowed) | Google sign-in |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `EMAIL_FROM` | For email | Outgoing email |
| `GEMINI_API_KEY` | Optional | Enables LLM features |
| `GEMINI_MODEL`, `GEMINI_EMBEDDING_MODEL`, `GEMINI_EMBEDDING_DIM` | No | Model selection (defaults `gemini-flash-latest`, `gemini-embedding-001`, 768) |
| `RUN_WORKERS` | No (true) | Run Workers in the web process |
| `CAMPAIGN_RATE_DELAY_MS` | No (250, minimum 250) | Spacing between Campaign sends |
| `CAMPAIGN_WORKER_CONCURRENCY` | No (2) | Concurrent Campaign Jobs |
| `TRUST_PROXY_HOPS` | No (0) | Proxy hops trusted when deriving the client IP |
| `CLIENT_URL`, `APP_URL` | No | Frontend and backend public URLs |

---

<a id="11-constraints-and-assumptions"></a>
## 11. Constraints and assumptions

**TABLE 11.1 — Constraints**

| Constraint | Detail |
|---|---|
| Platform policy | Outbound Messages outside the 24-hour window require Meta-approved Templates; Meta controls approval and pricing. |
| Throughput | Meta Tier-1 numbers allow ≈ 250 Messages/min; Inboxly sends at most 240/min per Worker. |
| Email volume | Gmail SMTP allows ≈ 500 emails/day. |
| Hosting tier | The free Render instance sleeps when idle; the first request after idling can take up to ≈ 1 minute (the SDK's default timeout is 60 s for this reason). |
| Public HTTPS | Inbound Webhooks need a public HTTPS URL; local development requires a tunnel. |
| LLM quota | AI features depend on the Gemini quota and degrade to deterministic behaviour when it is exhausted. |

**Assumptions.** Members use a current browser; each Workspace connects at
least one WhatsApp Number to send Messages; the managed database and Redis are
reachable from the application host over TLS.

---

<a id="12-installation-and-verification-procedure"></a>
## 12. Installation and verification procedure

**TABLE 12.1 — Steps**

| Step | Command (run in) | Expected result |
|---|---|---|
| 1. Install backend packages | `npm install` (backend/) | Dependencies installed, Prisma client generated |
| 2. Install frontend packages | `npm install` (frontend/) | Dependencies installed |
| 3. Configure | `cp .env.example .env`, then fill in Table 10.1 (backend/) | Server validates configuration on start |
| 4. Create tables | `node scripts/prisma-cli.js migrate deploy` (backend/) | 52 migrations applied |
| 5. Start API + Workers | `npm run dev` (backend/) | API on http://localhost:4000 |
| 6. Start frontend | `npm run dev` (frontend/) | SPA on http://localhost:5173 |
| 7. Liveness check | `curl http://localhost:4000/api/v1/health` | `{"status":"ok", ...}` |
| 8. Backend tests | `npm test` (backend/) | 894 tests: 853 pass, 41 skip without a local database, 0 fail |
| 9. Frontend tests | `node --test "src/**/*.test.mjs"` (frontend/) | 45 pass |
| 10. SDK tests | `npm test` (sdk/) | 12 pass |
| 11. SDK smoke test | `npm install inboxly`, then call `me()` with a key | Workspace identity, or `AuthenticationError` for an invalid key |
