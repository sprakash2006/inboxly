# Inboxly — Technical Documentation for the Research Paper, Report and Presentation

> **Purpose of this document.** This is the single source of technical truth for
> three deliverables: the **IEEE-format article**, the **project report** and the
> **presentation (PPT)**. Every section follows the mandated PPT sequence, every
> statement describes the system from a **technical and system perspective**, and
> every number was measured from this repository or from the deployed system.
> The companion document [SYSTEM_REQUIREMENTS.md](SYSTEM_REQUIREMENTS.md) holds the
> hardware, software and technology-stack specification.
>
> Measurements taken on **17–18 October 2026** against commit `9259a4c` and the
> deployment at `https://inboxly-ybh3.onrender.com`.

---

## Contents

0. [Information (title slide)](#0-information)
1. [Nomenclature](#1-nomenclature)
2. [Introduction](#2-introduction)
3. [Problem Statement](#3-problem-statement)
4. [Aim](#4-aim)
5. [Objectives (module-wise)](#5-objectives)
6. [Literature Review](#6-literature-review)
7. [Technologies](#7-technologies)
8. [System Architecture and Data Flow Diagrams](#8-system-architecture)
9. [Methodology — Modules, Descriptions and Workflows](#9-methodology)
10. [Results](#10-results)
11. [Testing and Software Development Model](#11-testing)
12. [Advantages and Disadvantages](#12-advantages-and-disadvantages)
13. [Conclusion and Future Scope](#13-conclusion)
14. [References (IEEE style)](#14-references)
- [Appendix A — Presentation style guide](#appendix-a--presentation-style-guide)
- [Appendix B — IEEE article skeleton](#appendix-b--ieee-article-skeleton)
- [Appendix C — Report chapter mapping](#appendix-c--report-chapter-mapping)
- [Appendix D — List of figures and tables](#appendix-d--list-of-figures-and-tables)

---

<a id="0-information"></a>
## 0. Information

Fill in the bracketed fields before submission. Everything else is fixed.

**TABLE 0.1 — Title slide information**

| Field | Value |
|---|---|
| Project title | **Inboxly: A Multi-Tenant, Queue-Driven WhatsApp Business Messaging Platform with an Integrated CRM, Workflow Engine and Retrieval-Augmented AI Agent** |
| Short title | Inboxly |
| Domain | Distributed web systems · Business messaging · Applied AI |
| Institute | [Vishwakarma Institute of Technology, Pune] |
| Department | [Department name] |
| Course | [Course name] — Engineering Design and Innovation (EDI), TY Semester I |
| Academic year | [2026–27] |
| Team members | [Name — Roll No.] × [n] |
| Guide | [Guide name, designation] |
| Source code | `https://github.com/sprakash2006/inboxly` |
| Deployed system | `https://inboxly-ybh3.onrender.com` |
| Published package | `https://www.npmjs.com/package/inboxly` (v0.1.0) |

---

<a id="1-nomenclature"></a>
## 1. Nomenclature

Use **exactly** these terms in the article, report and PPT. The right-hand column
lists synonyms that must **not** be used, so that one concept always has one name.

**TABLE 1.1 — Uniform terminology**

| Term (use this) | Definition in Inboxly | Do not write |
|---|---|---|
| **Workspace** | The tenant: an isolated business account. Every row of business data carries a `workspaceId`. | account, organisation, company, tenant (except when explaining multi-tenancy) |
| **User** | A person with login credentials. | customer (a customer is a Contact) |
| **Member** | A User's membership in a Workspace, with one **Role**. | employee, staff |
| **Role** | Access level of a Member: `VIEWER` < `AGENT` < `CLIENT` (displayed as *Member*) < `ADMIN`. | permission level, user type |
| **Contact** | An end customer reachable by phone number and/or email. | customer, lead (a Lead is separate), subscriber |
| **WhatsApp Number** | A phone number registered on the Meta WhatsApp Business Platform and connected to a Workspace (`WaNumber`). | sender ID, line |
| **Conversation** | The message thread between one WhatsApp Number and one Contact. | chat, ticket |
| **Message** | One inbound or outbound unit of content within a Conversation. Status: `PENDING → SENT → DELIVERED → READ` or `FAILED`. | text, SMS |
| **Customer Service Window** | The 24-hour period after a Contact's last inbound Message in which free-form Messages are allowed. | session, reply window |
| **Template** | A Meta-approved, parameterised Message format (`{{1}}`, `{{2}}`, …) required outside the Customer Service Window. | format, layout |
| **Campaign** | A bulk send of one Template to many Recipients. Status: `DRAFT, SCHEDULED, RUNNING, PAUSED, COMPLETED, FAILED, CANCELLED`. | broadcast, blast |
| **Recipient** | One Contact's entry in a Campaign, with its own delivery status. | target |
| **Email Campaign** | A bulk email send through SMTP, optionally rewritten by the LLM. | newsletter |
| **Workflow** | A user-defined automation graph: one Trigger node followed by up to 20 Action nodes. | flow, bot, automation (use only as the module name) |
| **Workflow Run** | One execution of a Workflow for one Conversation. | instance, session |
| **Lead / Deal / Task** | CRM entities: a prospective customer, a sales opportunity in a pipeline stage, and a follow-up item. | prospect, opportunity, to-do |
| **AI Agent** | The LLM-backed responder that answers inbound Messages from a Workspace knowledge base. | bot, chatbot (except in the literature review) |
| **LLM** | Large Language Model; Google Gemini in this system. | AI model, GPT |
| **Queue / Job / Worker** | A BullMQ queue stored in Redis; a unit of background work; the process that consumes Jobs. | task (reserved for CRM), thread |
| **Inbound Webhook** | An HTTP callback **from** Meta to Inboxly (`POST /api/v1/webhook/meta`). | callback, hook |
| **Outgoing Webhook** | An HTTP callback **from** Inboxly to a Workspace-registered URL. | notification URL |
| **Public API** | The API-key-authenticated REST surface under `/api/v1/public`. | developer API, external API |
| **API Key / Scope** | A hashed credential for the Public API; a named permission attached to it (e.g. `messages:send`). | token (reserved for JWT), permission |
| **SDK** | The `inboxly` npm package: a Node.js client for the Public API. | library, wrapper |
| **Quota / Wallet** | Monthly free Message allowance of a Plan; prepaid balance charged once the Quota is used. | credits, balance |
| **Opt-out** | A Contact who sent `STOP`/`UNSUBSCRIBE`; never messaged until they send `START`. | unsubscribe list, block list |

**Symbols and abbreviations.** API — Application Programming Interface · CRM —
Customer Relationship Management · DFD — Data Flow Diagram · HMAC — Hash-based
Message Authentication Code · JWT — JSON Web Token · ORM — Object-Relational
Mapping · PKCE — Proof Key for Code Exchange · RAG — Retrieval-Augmented
Generation · REST — Representational State Transfer · SaaS — Software as a
Service · SMTP — Simple Mail Transfer Protocol · SSE — Server-Sent Events ·
SPA — Single-Page Application · AES-GCM — Advanced Encryption Standard in
Galois/Counter Mode.

---

<a id="2-introduction"></a>
## 2. Introduction

Instant-messaging platforms have become a primary channel between businesses and
their customers. WhatsApp exposes business messaging through the **Meta WhatsApp
Business Cloud API**, a REST interface with strict platform rules: outbound
Messages outside the 24-hour Customer Service Window must use pre-approved
Templates, each WhatsApp Number has a tier-based throughput limit, and all
inbound traffic arrives asynchronously as HMAC-signed Inbound Webhooks.

Using this API directly requires a business to build a substantial backend:
signature verification, idempotent event processing, rate-limited bulk dispatch,
retry and recovery logic, delivery-status tracking, Template lifecycle
management and per-tenant billing. In addition, the conversations produced by
WhatsApp are commercially valuable only if they are linked to a CRM and, where
possible, answered automatically.

**Inboxly** is a multi-tenant SaaS platform that implements this backend. It is a
three-tier web system — a React SPA, a Node.js/Express REST server, and a
PostgreSQL + Redis data tier — with eight BullMQ Queues that move every
long-running or externally dependent operation (Campaign dispatch, Inbound
Webhook processing, Workflow execution, email delivery, Outgoing Webhooks,
billing and the autonomous agent) off the request path. On top of the messaging
core it provides a CRM (Leads, Deals, Tasks), a graph-based Workflow engine, an
LLM-backed AI Agent with hybrid semantic–lexical retrieval, a scoped Public API
and a published Node.js SDK.

**TABLE 2.1 — System at a glance (measured from the repository)**

| Metric | Value |
|---|---|
| Backend source (JS) | 377 files · 65,919 lines |
| Frontend source (JS/JSX) | 95 files · 38,739 lines |
| SDK source | 11 files · 829 lines |
| REST endpoints (all routers) | 431 route handlers in 45 route modules |
| Public API endpoints | 68 |
| Data model | 86 Prisma models · 28 enums · 52 migrations |
| Background Queues / Workers | 8 Queues · 8 Workers |
| Automated test cases | 965 (backend 894 + schema 11 + OTP 3, frontend 45, SDK 12) |

---

<a id="3-problem-statement"></a>
## 3. Problem Statement

Small and medium businesses that adopt WhatsApp as a customer channel face five
technical problems that the raw Meta Cloud API does not solve:

1. **Reliability of asynchronous I/O.** Inbound Webhooks can be redelivered,
   arrive out of order or arrive in bursts; processing them inline in the HTTP
   handler causes timeouts, duplicate automated replies and lost events.
2. **Rate-limited bulk dispatch.** A Campaign to thousands of Recipients must
   respect per-number throughput limits (≈250 Messages/min on Tier 1), survive
   process restarts mid-send, never send to the same Recipient twice, and never
   charge twice.
3. **Fragmented data.** Conversations, contacts and sales pipelines usually live
   in separate tools, so a reply to a Campaign does not become a Lead and a
   Deal-stage change cannot trigger a Message.
4. **Manual response load.** Repetitive questions consume agent time, while a
   naive LLM responder hallucinates when it is not grounded in business data.
5. **Secure multi-tenancy and integration.** Many businesses share one
   deployment, so every query, credential and API call must be tenant-scoped,
   encrypted and permission-checked, and external systems need a safe,
   programmatic interface.

**Problem statement (one sentence for the slide).** *To design and implement a
secure, multi-tenant platform that reliably processes WhatsApp Business traffic
at scale through asynchronous Queues, unifies messaging with CRM data, automates
responses with a Workflow engine and a grounded AI Agent, and exposes these
capabilities through a scoped Public API and SDK.*

---

<a id="4-aim"></a>
## 4. Aim

To build and deploy a queue-driven, multi-tenant web platform that integrates the
Meta WhatsApp Business Cloud API with a CRM, a Workflow engine, a
retrieval-augmented AI Agent and a scoped Public API, and to evaluate it through
automated testing and live measurements.

---

<a id="5-objectives"></a>
## 5. Objectives

Objectives are stated per module (module numbers match Section 9).

**TABLE 5.1 — Module-wise objectives**

| Module | Objective |
|---|---|
| **M1 Authentication & Access Control** | Provide stateless JWT authentication with rotating refresh tokens, bcrypt password hashing, Google OAuth sign-in, and four-level role-based access control enforced on every Workspace route. |
| **M2 Workspace & Multi-Tenancy** | Isolate every Workspace's data by `workspaceId` scoping in every query, encrypt stored third-party credentials with AES-256-GCM, and support Member invitations. |
| **M3 WhatsApp Number & Template Management** | Connect WhatsApp Numbers, create parameterised Templates, submit them to Meta for review and synchronise their approval status. |
| **M4 Inbound Message Processing** | Verify Inbound Webhook signatures (HMAC-SHA256), enqueue events, and process them with per-Contact ordering through a fixed automation pipeline. |
| **M5 Shared Inbox & Conversations** | Store two-way Conversations, enforce the 24-hour Customer Service Window, and push changes to browsers in real time over SSE. |
| **M6 Contacts, Segments & Opt-outs** | Manage Contacts with CSV import/export, saved Segments and automatic STOP/START Opt-out handling. |
| **M7 WhatsApp Campaign Engine** | Dispatch Templates to large audiences through a rate-limited Worker with atomic Recipient claiming, retries, pause/resume and crash recovery. |
| **M8 Email Campaign Engine** | Compose emails with LLM rewriting, render previews and deliver through SMTP from a throttled Queue. |
| **M9 Workflow Automation Engine** | Execute user-defined Trigger→Action graphs (keyword, welcome, media and CRM triggers; message, buttons, wait-for-reply, delay, tag, task and AI actions) with persisted, resumable Runs. |
| **M10 AI Agent** | Answer inbound Messages with an LLM grounded in Workspace knowledge using hybrid semantic (embedding cosine) and lexical retrieval, with escalation rules and deterministic fallbacks. |
| **M11 CRM** | Manage Leads, Deals (six-stage pipeline with stage history) and Tasks, and convert Campaign replies into Leads automatically. |
| **M12 Billing & Metering** | Meter every outbound Message against a Plan Quota, charge the Wallet beyond it, refund on Meta rejection, and accept top-ups through a payment gateway. |
| **M13 Public API, Outgoing Webhooks & SDK** | Expose 68 scoped, rate-limited REST endpoints authenticated by hashed API Keys, deliver Outgoing Webhooks with retries, and publish a dependency-free Node.js SDK. |
| **M14 Analytics** | Compute delivery, read and Campaign statistics per Workspace. |

---

<a id="6-literature-review"></a>
## 6. Literature Review

**TABLE 6.1 — Literature survey**

| # | Work | Contribution | Limitation / gap | How Inboxly addresses it |
|---|---|---|---|---|
| [1] | Mustafa *et al.*, "The Impact of Using WhatsApp Business (API) in Marketing for Small Business," IEEE SNAMS 2023 | Mixed-method study: the WhatsApp Business API improves engagement, operations and sales conversion for small firms; flags data privacy and customer fatigue. | Business study; no system design for using the API reliably. | Provides the system: queued processing, Opt-out handling (fatigue) and encrypted credentials (privacy). |
| [2] | Adam, Wessel and Benlian, "AI-based chatbots in customer service and their effects on user compliance," *Electronic Markets*, 2021 | Randomised experiment: anthropomorphic cues and foot-in-the-door raise user compliance with chatbots. | Studies user behaviour, not grounding or integration. | AI Agent with a configurable persona, grounded in Workspace knowledge. |
| [3] | Camilleri and Troise, "Live support by chatbots with artificial intelligence: A future research agenda," *Service Business*, 2023 | PRISMA systematic review: chatbots can link to CRM data; human-like support is still immature. | Review only; identifies CRM integration and escalation as open needs. | AI Agent reads CRM context and hands off to a human through escalation rules. |
| [4] | Lewis *et al.*, "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," NeurIPS 2020 | Combines a generator with a dense retrieval index; outputs are more specific and factual than generation alone. | Dense-only retrieval misses exact names and codes. | Hybrid retrieval: embedding cosine similarity **plus** a lexical index, with lexical fallback when embeddings are unavailable. |
| [5] | Kreps, Narkhede and Rao, "Kafka: A Distributed Messaging System for Log Processing," NetDB 2011 | Log-based, high-throughput publish/subscribe for event streams. | Designed for streams; no built-in per-job retries, delays or scheduling. | Uses a job queue (BullMQ) because the workload is discrete Jobs needing retries, delays and de-duplication. |
| [6] | Dobbelaere and Esmaili, "Kafka versus RabbitMQ," ACM DEBS 2017 | Comparative study: the choice of broker depends on delivery guarantees, routing and throughput needs. | Neither system is evaluated for job semantics (retry/backoff/delay). | Motivates the queue choice; Redis-backed Jobs with exponential backoff (3–8 attempts). |
| [7] | Bezemer and Zaidman, "Multi-tenant SaaS applications: maintenance dream or nightmare?" IWPSE-EVOL 2010 | Shared-instance multi-tenancy gives economies of scale but raises isolation and maintenance risks. | Conceptual; leaves enforcement to the implementer. | Shared-schema tenancy with mandatory `workspaceId` scoping, tested by isolation test cases. |
| [8] | Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, 2000 | Defines REST: stateless, uniform, resource-oriented interfaces. | Architectural style, not an implementation. | All 431 endpoints are stateless REST resources under `/api/v1`. |
| [9]–[11] | RFC 7519 (JWT), RFC 6749 (OAuth 2.0), RFC 7636 (PKCE) | Standards for signed tokens, delegated authorisation and code-interception protection. | Specifications only. | 15-min access JWT + 7-day rotating refresh token; OAuth 2.0 authorisation server accepting only `S256` PKCE. |
| [12] | Provos and Mazières, "A Future-Adaptable Password Scheme," USENIX 1999 | bcrypt: adaptive, salted password hashing. | — | bcrypt with cost factor 12. |
| [13] | NIST SP 800-38D (GCM) | Authenticated encryption mode. | — | AES-256-GCM for stored credentials, with key IDs for rotation. |

**Research gap.** The surveyed work treats WhatsApp marketing [1], chatbot
behaviour [2], [3] and retrieval-augmented generation [4] as separate topics. No
surveyed system combines (i) reliable queue-based processing of WhatsApp traffic,
(ii) CRM integration, (iii) a resumable Workflow engine and (iv) a grounded AI
Agent in one tenant-isolated platform with a programmatic interface. Inboxly
targets this combined gap.

---

<a id="7-technologies"></a>
## 7. Technologies

**TABLE 7.1 — Technology stack**

| Layer | Technology (version from `package-lock.json`) | Role in Inboxly |
|---|---|---|
| Runtime | Node.js 22 LTS | Executes the API server, Workers and SDK |
| Web framework | Express 5.2 | REST routing, middleware chain |
| Validation | Zod 3.25 | Schema validation of every request body |
| ORM | Prisma 5.22 with `@prisma/adapter-pg` | Type-safe queries, migrations (52) |
| Database | PostgreSQL (Supabase-managed) | System of record: 86 models |
| Cache / broker | Redis (Upstash-managed), ioredis 5.10 | Queues, rate-limit counters, locks, pub/sub |
| Job queue | BullMQ 5.76 | 8 Queues with retries, backoff, delays, schedules |
| Frontend | React 18.3, Vite 7.3 | SPA with code-split, lazy-loaded pages |
| Charts / icons | Recharts 3.8, Lucide | Analytics visualisation, icon set |
| Real-time | Server-Sent Events + Redis pub/sub | Cross-process push to browsers |
| Messaging | Meta WhatsApp Business Cloud API | Send/receive Messages, Template review |
| LLM | Google Gemini (`gemini-flash-latest`), `@google/genai` 2.10 | AI Agent, email rewrite, Template drafting |
| Embeddings | `gemini-embedding-001` (768-dim) | Semantic retrieval for the knowledge index |
| Authentication | jsonwebtoken 9.0, bcryptjs 2.4, Passport 0.7 (Google OAuth 2.0) | Sessions, password hashing, social sign-in |
| Email | Nodemailer 9.0 over SMTP | Verification, invitations, Email Campaigns |
| Payments | Razorpay 2.9 | Wallet top-ups and subscriptions |
| Document parsing | pdf-parse, mammoth, csv-parse | Knowledge upload, CSV import |
| File upload | Multer 2.4 with content verification | Template media, CSV |
| Testing | Node.js built-in test runner (`node:test`) | 965 automated test cases |
| Hosting | Render (web service), Supabase, Upstash | Production deployment |
| Distribution | npm registry | `inboxly` SDK v0.1.0 |

**Design rationale (one line each, for the slide notes).**
*Express 5* — native async error propagation. *Prisma* — schema-first migrations
and compile-time query shapes. *PostgreSQL* — relational integrity across 86
related models and transactional charging. *BullMQ over Kafka* — the workload
is discrete Jobs that need retries, delays, schedules and de-duplication, which
a job queue provides natively and a log does not [5], [6]. *SSE over
WebSockets* — one-directional server push is sufficient and works over plain
HTTP. *Gemini* — one provider for generation and embeddings.

---

<a id="8-system-architecture"></a>
## 8. System Architecture

### 8.1 Layered architecture

**Fig. 8.1 — Layered system architecture**

```mermaid
flowchart TB
  subgraph L1["Presentation tier"]
    SPA["React 18 SPA<br/>37 pages, lazy-loaded"]
    EXT["External system<br/>(SDK / HTTP client)"]
  end
  subgraph L2["Application tier — Node.js 22 / Express 5"]
    MW["Middleware chain<br/>security headers · CORS · rate limit · JWT/API-Key auth · workspace context · RBAC · Zod"]
    RT["Routers (45 modules, 431 handlers)"]
    SV["Services (90 modules)<br/>business logic"]
    SSE["SSE endpoint"]
  end
  subgraph L3["Asynchronous tier — BullMQ Workers"]
    W1["webhooks"]
    W2["campaigns"]
    W3["workflows"]
    W4["emails / email-campaigns"]
    W5["outgoing-webhooks"]
    W6["billing"]
    W7["agent"]
  end
  subgraph L4["Data tier"]
    PG[("PostgreSQL<br/>86 models")]
    RD[("Redis<br/>queues · locks · counters · pub/sub")]
  end
  subgraph L5["External services"]
    META["Meta WhatsApp Cloud API"]
    GEM["Google Gemini"]
    SMTP["SMTP server"]
    RZP["Razorpay"]
  end
  SPA -->|HTTPS REST + JWT| MW
  EXT -->|HTTPS REST + x-api-key| MW
  MW --> RT --> SV
  SV --> PG
  SV -->|enqueue Job| RD
  RD --> W1 & W2 & W3 & W4 & W5 & W6 & W7
  W1 & W2 & W3 & W4 & W5 & W6 & W7 --> PG
  SV -->|publish event| RD
  RD -->|subscribe| SSE -->|text/event-stream| SPA
  META -->|Inbound Webhook, HMAC-SHA256| MW
  W2 & W3 & W1 -->|Graph API| META
  W1 & SV --> GEM
  W4 --> SMTP
  SV --> RZP
```

**Deployment view.** A single Render web service runs the Express server, all
eight Workers and the built SPA (`frontend/dist` served as static assets);
PostgreSQL is hosted on Supabase and Redis on Upstash. Workers can be moved to a
second process (`npm run start:worker`) without code changes, because every
cross-process interaction already goes through Redis (Queues, locks, pub/sub).

**Fig. 8.2 — Deployment diagram**

```mermaid
flowchart LR
  B["Browser"] -->|HTTPS| R
  C["Client app + SDK"] -->|HTTPS| R
  M["Meta Cloud API"] -->|HTTPS webhook| R
  subgraph R["Render web service (Node.js 22)"]
    A["Express API + static SPA"]
    W["8 BullMQ Workers"]
  end
  A & W -->|TLS, pooled :6543| S[("Supabase PostgreSQL")]
  A & W -->|TLS rediss://| U[("Upstash Redis")]
  W -->|HTTPS| M
  A & W -->|HTTPS| G["Google Gemini"]
```

### 8.2 Data Flow Diagrams

Notation: rectangles = external entities, rounded nodes = processes, cylinders =
data stores (D1…D8).

**Fig. 8.3 — DFD Level 0 (context diagram)**

```mermaid
flowchart LR
  BU["Business Member"]
  CU["Contact (end customer)"]
  META["Meta WhatsApp Cloud API"]
  EXT["External system (SDK)"]
  LLM["Google Gemini"]
  PAY["Razorpay"]
  P0(("0<br/>Inboxly<br/>Platform"))
  BU -->|credentials, Templates, Campaigns, Workflows, CRM edits| P0
  P0 -->|dashboards, Conversations, analytics, real-time events| BU
  CU -->|WhatsApp Messages| META
  META -->|Inbound Webhooks: Messages, statuses, Template reviews| P0
  P0 -->|send Message / Template requests| META
  META -->|Messages| CU
  EXT -->|API-Key requests| P0
  P0 -->|JSON responses, Outgoing Webhooks| EXT
  P0 -->|prompts, texts to embed| LLM
  LLM -->|generated text, embeddings| P0
  BU -->|top-up payment| PAY
  PAY -->|payment webhook| P0
```

**Fig. 8.4 — DFD Level 1**

```mermaid
flowchart TB
  BU["Business Member"]
  META["Meta Cloud API"]
  EXT["External system"]
  P1(("1.0<br/>Authenticate &<br/>authorise"))
  P2(("2.0<br/>Manage Contacts,<br/>Templates, CRM"))
  P3(("3.0<br/>Process inbound<br/>events"))
  P4(("4.0<br/>Dispatch<br/>Campaigns"))
  P5(("5.0<br/>Execute<br/>Workflows"))
  P6(("6.0<br/>AI Agent<br/>response"))
  P7(("7.0<br/>Meter &<br/>bill"))
  P8(("8.0<br/>Public API &<br/>Outgoing Webhooks"))
  D1[("D1 Users / Members")]
  D2[("D2 Contacts / Segments / Opt-outs")]
  D3[("D3 Conversations / Messages")]
  D4[("D4 Templates / Campaigns / Recipients")]
  D5[("D5 Workflows / Runs")]
  D6[("D6 Leads / Deals / Tasks")]
  D7[("D7 Plans / Wallet / Usage")]
  D8[("D8 Redis Queues")]
  BU --> P1 --> D1
  P1 --> P2
  P2 <--> D2 & D4 & D6
  META -->|Inbound Webhook| P3
  P3 --> D8
  D8 --> P3
  P3 <--> D3
  P3 --> D2
  P3 --> P5
  P3 --> P6
  P3 --> D6
  P2 -->|launch| P7 --> D7
  P7 --> D8 --> P4
  P4 <--> D4
  P4 -->|send| META
  P5 <--> D5
  P5 -->|send| META
  P6 -->|reply| META
  EXT --> P8 --> P2
  P8 --> P7
  P3 -->|events| P8 -->|Outgoing Webhook| EXT
```

**Fig. 8.5 — DFD Level 2 for Process 3.0 (inbound event processing)**

```mermaid
flowchart TB
  META["Meta Cloud API"]
  P31(("3.1<br/>Verify HMAC-SHA256<br/>signature"))
  P32(("3.2<br/>Enqueue event<br/>key = number:contact"))
  P33(("3.3<br/>Acquire per-Contact<br/>Redis lock"))
  P34(("3.4<br/>Classify event"))
  P35(("3.5<br/>Store Message,<br/>open 24-h window"))
  P36(("3.6<br/>Opt-in / Opt-out"))
  P37(("3.7<br/>Campaign reply<br/>→ Lead"))
  P38(("3.8<br/>Automation chain"))
  P39(("3.9<br/>Update status /<br/>Template review"))
  D2[("D2 Contacts / Opt-outs")]
  D3[("D3 Conversations / Messages")]
  D4[("D4 Templates / Recipients")]
  D6[("D6 Leads")]
  D8[("D8 webhooks Queue")]
  META -->|raw body + x-hub-signature-256| P31
  P31 -->|valid| P32 --> D8 --> P33 --> P34
  P31 -->|invalid → 401| META
  P34 -->|message| P35 --> D3
  P34 -->|status| P39 --> D3 & D4
  P34 -->|template event| P39
  P35 --> P36 --> D2
  P36 -->|not opted out| P37 --> D6
  P37 --> P38
  P38 -->|"keyword → welcome / away → Workflow → AI Agent"| D3
```

**Fig. 8.6 — DFD Level 2 for Process 4.0 (Campaign dispatch)**

```mermaid
flowchart TB
  BU["Business Member / SDK"]
  P41(("4.1<br/>Validate &<br/>estimate cost"))
  P42(("4.2<br/>Reserve Quota,<br/>charge Wallet"))
  P43(("4.3<br/>Enqueue launch<br/>or schedule"))
  P44(("4.4<br/>Claim Recipient<br/>PENDING→SENDING"))
  P45(("4.5<br/>Build Template<br/>payload"))
  P46(("4.6<br/>Send via Graph API<br/>≥250 ms spacing"))
  P47(("4.7<br/>Record result,<br/>retry / refund"))
  META["Meta Cloud API"]
  D2[("D2 Opt-outs")]
  D4[("D4 Campaigns / Recipients")]
  D7[("D7 Wallet / Usage")]
  D8[("D8 campaigns Queue")]
  BU --> P41 --> P42 --> D7
  P42 --> P43 --> D8 --> P44 --> D4
  P44 -->|check| D2
  P44 --> P45 --> P46 --> META
  META -->|message id / error| P47 --> D4
  P47 -->|rejected → refund| D7
  P47 -->|retryable → re-enqueue| D8
```

---

<a id="9-methodology"></a>
## 9. Methodology

Each module is described by its **purpose**, **technical design** and **workflow**.

### M1 — Authentication and Access Control

**Design.** Passwords are hashed with bcrypt (cost 12). Login issues a
short-lived access JWT (15 min) and a refresh token (7 days). Only a SHA-256
hash of each refresh token is stored, and the token is **rotated on every use**;
all tokens from one sign-in share a family ID, so presenting an already-rotated
token (evidence that two parties hold the chain) revokes the whole family. Access tokens can be denylisted in Redis on logout. Google sign-in
uses Passport's OAuth 2.0 strategy with a signed `state` parameter. Inboxly also
acts as an OAuth 2.0 authorisation server for third-party apps and accepts only
`S256` PKCE. Authorisation is role-based: `VIEWER < AGENT < CLIENT (Member) <
ADMIN`; `authorize(role)` middleware compares role rank on every Workspace route.
Login limiters count **failures only** and key on both client IP and the email
being tried, which stops password spraying. Unknown-email logins run a dummy
bcrypt comparison so response time does not reveal which emails exist.

**Fig. 9.1 — Login and token refresh workflow**

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as API
  participant DB as PostgreSQL
  participant R as Redis
  B->>A: POST /auth/login {email, password}
  A->>R: check failure counters (IP, email)
  A->>DB: find User
  A->>A: bcrypt.compare (dummy hash if no User)
  alt valid
    A->>DB: store refresh token (hashed)
    A-->>B: access JWT (15 min) + refresh token (7 d)
  else invalid
    A->>R: increment failure counters
    A-->>B: 401
  end
  B->>A: POST /auth/refresh {refreshToken}
  A->>DB: verify, revoke old, issue new (rotation)
  A-->>B: new access JWT + new refresh token
```

### M2 — Workspace and Multi-Tenancy

**Design.** Shared-database, shared-schema multi-tenancy: every business table
has a `workspaceId` foreign key and every service query filters by it. The
`workspaceContext` middleware loads the Member's role, blocks suspended
Workspaces and inactive subscriptions, and injects `workspaceId` before any
controller runs. Third-party secrets (WhatsApp access tokens, integration
credentials) are encrypted at rest as `v2:<kid>:<iv>:<tag>:<ciphertext>` with
AES-256-GCM; the authentication tag rejects tampered values and the key ID
allows key rotation without downtime. Members are added by signed, expiring
invitations.

**Workflow.** Request → JWT verified → `workspaceContext` (membership, role,
suspension, subscription) → `authorize(role)` → Zod validation → service query
scoped by `workspaceId` → response.

### M3 — WhatsApp Number and Template Management

**Design.** A WhatsApp Number stores its Meta phone-number ID and an encrypted
access token. Templates are created with a category (`MARKETING`, `UTILITY`,
`AUTHENTICATION`), a language and Meta's component structure (HEADER, BODY,
FOOTER, BUTTONS). Header media is uploaded through Meta's resumable upload API
and the bytes are kept as a `TemplateAsset`, so the image can be re-sent after
approval. Review results arrive as `message_template_status_update` Inbound
Webhooks, and an explicit sync endpoint reconciles status from the Graph API.

**Workflow.** Draft Template → validate body variables → submit to Meta →
status `PENDING` → Inbound Webhook `APPROVED`/`REJECTED` → status updated →
dashboards refreshed through SSE.

### M4 — Inbound Message Processing

**Design.** `POST /api/v1/webhook/meta` reads the **raw request body**, computes
`HMAC-SHA256(META_APP_SECRET, rawBody)` and compares it with
`x-hub-signature-256` in constant time (`crypto.timingSafeEqual`). A valid event
is acknowledged immediately and enqueued in the `webhooks` Queue (8 attempts,
exponential backoff from 5 s). The Worker runs 3 Jobs concurrently but holds a
Redis lock per `number:contact` key, so Messages from one Contact are processed
strictly in order while different Contacts proceed in parallel; this lock
prevents a burst of two Messages from producing two welcome replies.

**Fig. 9.2 — Inbound automation chain (fixed precedence)**

```mermaid
flowchart TB
  A["Inbound Message"] --> B["Store Message, open 24-h Customer Service Window"]
  B --> C{"START / SUBSCRIBE<br/>and opted out?"}
  C -->|yes| C1["Clear Opt-out, confirm"] --> Z["End"]
  C -->|no| D{"STOP / UNSUBSCRIBE?"}
  D -->|yes| D1["End open flow, or add Opt-out"] --> Z
  D -->|no| E["Campaign reply → Lead (if enabled)"]
  E --> F{"Open Workflow Run<br/>awaiting reply?"}
  F -->|yes| F1["Resume Run with this Message"] --> Z
  F -->|no| G{"Keyword / welcome /<br/>away rule matches?"}
  G -->|yes| G1["Send automated reply"] --> Z
  G -->|no| H{"Workflow Trigger<br/>matches?"}
  H -->|yes| H1["Start Workflow Run"] --> Z
  H -->|no| I{"AI Agent deployed?"}
  I -->|yes| I1["Generate grounded reply<br/>or escalate"] --> Z
  I -->|no| Z
```

Status Inbound Webhooks (`sent`, `delivered`, `read`, `failed`) update the
Message and Campaign Recipient rows and publish SSE events.

### M5 — Shared Inbox and Conversations

**Design.** A Conversation links one Contact and one WhatsApp Number within a
Workspace and is indexed on `(workspaceId, contactId, waNumberId)` and
`(workspaceId, lastMessageAt)` for thread lookup and keyset-paginated inbox
lists. The service enforces the Customer Service Window: a free-form send is refused
with a specific error code if the last inbound Message is older than 24 hours,
and only a Template send is allowed. Conversations support assignment, notes,
resolve/reopen and media. Real-time updates use **SSE**: every relevant write
publishes a small event on Redis pub/sub, and each SSE connection (one per open
browser tab, scoped to one Workspace) forwards it so the browser re-fetches only
what changed. Because `EventSource` cannot send headers, the stream is opened
with a 60-second, single-Workspace stream token signed with a key derived from
(not equal to) the access-token secret.

### M6 — Contacts, Segments and Opt-outs

**Design.** A Contact requires a name and at least one of phone number or email;
phone numbers are normalised to E.164 and unique per Workspace. CSV import
verifies file content (not only the extension), caps the size at 10 MB and
creates or matches Contacts. Segments are saved Contact groups used as Campaign
audiences. Opt-outs are recorded automatically from `STOP`/`UNSUBSCRIBE` and
checked before every send; an opted-out Recipient is marked *skipped*, never
charged and never retried.

### M7 — WhatsApp Campaign Engine

**Design.** A Campaign moves through
`DRAFT → SCHEDULED → RUNNING ⇄ PAUSED → COMPLETED / FAILED / CANCELLED`.
At launch, the cost is computed (Quota first, then Wallet at the Template
category's rate) and charged once, up front. The `campaigns` Worker claims each
Recipient atomically (`PENDING → SENDING`), so two concurrent runs can never
send to the same person, builds the Template payload (variables can come from
Contact fields or per-Recipient CSV values), and waits **at least 250 ms**
between sends (≤ 240 Messages/min, below Meta's Tier-1 limit of ≈250/min; the
earlier 60 ms spacing triggered Meta error 131042). Retryable failures move to
`RETRYING`; Meta rejections are refunded. On shutdown the send loop stops after
the in-flight Recipient and checkpoints the Campaign so another Worker resumes
it; a recovery sweep at boot resumes Campaigns stranded by a crash.

**Fig. 9.3 — Campaign lifecycle**

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> SCHEDULED: launch(scheduledAt)
  DRAFT --> RUNNING: launch()
  SCHEDULED --> RUNNING: schedule fires
  RUNNING --> PAUSED: pause()
  PAUSED --> RUNNING: resume()
  RUNNING --> COMPLETED: all Recipients settled
  RUNNING --> FAILED: unrecoverable error
  DRAFT --> CANCELLED: cancel()
  SCHEDULED --> CANCELLED: cancel()
  RUNNING --> CANCELLED: cancel()
  PAUSED --> CANCELLED: cancel()
```

### M8 — Email Campaign Engine

**Design.** A plain message can be rewritten by the LLM into structured email
content (subject, preheader, sections, call to action) in one of four tones; if
no LLM is configured the message is laid out unchanged. The HTML is rendered
from a single template with a colour palette derived from the Workspace accent
colour, previewed exactly as sent, and test-sent to one inbox. Delivery runs in
the `email-campaigns` Queue, one Recipient at a time with spacing to respect
SMTP provider limits (Gmail ≈500/day). Per-Recipient results are stored, and
scheduled Campaigns are recovered after a restart.

### M9 — Workflow Automation Engine

**Design.** A Workflow is stored as a node list
`{id, type: trigger|action, subtype, value}`. It is validated at save time
(known Triggers and Actions, at most 20 Actions) by the same module the runtime
uses (`workflowGraph.js`).

**TABLE 9.1 — Workflow node types**

| Kind | Subtypes |
|---|---|
| Triggers | `keyword`, `welcome`, `media` (image/document), `lead_created`, `lead_status`, `deal_stage`, `score_above` |
| Actions | `message`, `buttons`, `wait_reply`, `template`, `delay`, `tag`, `agent`, `task`, `lead_status`, `owner`, `sequence` |
| Conditions | `contains`, `equals`, `is_new_contact`, `has_tag`, `field_equals`, `field_set` |

**Execution model.** Each start creates a persisted **Workflow Run**. Steps run
in the `workflows` Queue; a `delay` step parks the Run with a `resumeAt` time,
and a `wait_reply` step parks it until the Contact's next Message (which then
becomes the input to the following condition and can be saved as a variable such
as `{{order_id}}`). A Run claimed by a Worker that stops writing is detected by
a sweep and resumed from its last persisted step. A marker is persisted
immediately before each customer-facing send so a recovered Run never repeats
that send. Replies to a menu are matched by button title, by option number or by
text, case-insensitively, which tolerates Meta's 20/24-character title truncation.

**Fig. 9.4 — Workflow Run execution**

```mermaid
flowchart LR
  T["Trigger matched"] --> R["Create Run (RUNNING)"]
  R --> S{"Next step"}
  S -->|message / template / buttons| M["Persist send-marker → send → clear marker"] --> S
  S -->|delay| D["Run → WAITING, resumeAt = now + d"] -->|"Job fires"| S
  S -->|wait_reply| W["Run → WAITING for reply"] -->|"next inbound Message"| S
  S -->|condition| C{"true?"} -->|yes| S
  C -->|no| E
  S -->|no more steps| E["Run → COMPLETED"]
```

### M10 — AI Agent

**Design.** The AI Agent is the **last** stage of the inbound chain: it answers
only when it is deployed and no Workflow or rule has already replied. A request
combines a configurable system prompt (persona, tone), the Conversation history
and passages retrieved from the Workspace knowledge base (uploaded PDF/DOCX/text
and crawled website pages, parsed with pdf-parse and mammoth). Retrieval is
**hybrid**: the cosine similarity between the question's 768-dimension
embedding and each chunk's embedding, combined with a lexical index, because
semantic search alone misses literal names and codes while lexical search alone
misses paraphrases. Every LLM and embedding call returns `null` instead of
throwing, so callers fall back deterministically (lexical-only ranking, or no
automated reply) when the provider is unavailable or out of quota. If the model
returns HTTP 503, the request is retried on a secondary model. Escalation rules
hand the Conversation to a human Member.

**Fig. 9.5 — AI Agent response pipeline**

```mermaid
flowchart LR
  Q["Inbound question"] --> E["Embed query<br/>(gemini-embedding-001)"]
  Q --> L["Lexical match"]
  E --> H["Hybrid ranking<br/>cosine + lexical"]
  L --> H
  H --> P["Prompt = system prompt<br/>+ history + top passages"]
  P --> G["Gemini generation"]
  G --> X{"Escalation rule hit?"}
  X -->|yes| HU["Hand off to Member"]
  X -->|no| S["Send reply in Conversation"]
  E -.->|provider down: null| L
```

An optional **autonomous CRM agent** (paid Plans) runs from the `agent` Queue on
a schedule: it claims due work items from a PostgreSQL work queue (a unique
index on `(workspaceId, activeKey)` prevents duplicate claims), acts on each CRM
record and records an audit trail.

### M11 — CRM (Leads, Deals, Tasks)

**Design.** Leads move through `NEW → CONTACTED → QUALIFIED / UNQUALIFIED / LOST
→ CONVERTED`. Converting a qualified Lead creates a Deal. Deals move through a
six-stage pipeline `QUALIFICATION → NEEDS_ANALYSIS → PROPOSAL → NEGOTIATION →
CLOSED_WON / CLOSED_LOST`; every stage change is written to `DealStageHistory`
and can fire a `deal_stage` Workflow Trigger. Tasks (`PENDING`, `COMPLETED`)
carry due dates for overdue tracking. When enabled, an inbound reply to a
Campaign creates a Lead automatically; this runs after the Opt-out check, so a
Contact who has just opted out is never turned into a Lead. The CRM overview
computes pipeline value, win rate and overdue Tasks.

### M12 — Billing and Metering

**Design.** Plans (Free, Basic, Growth) define a monthly Message Quota and
limits on Contacts, Members and API Keys. Every outbound path — inbox, Campaign,
Workflow, Public API, OTP — goes through one metering service: a unit of Quota
(or, beyond it, Wallet money at the Template category's per-Message rate) is
claimed **before** Meta is called and refunded if Meta refuses. Campaigns are
charged once at launch for all Recipients. Wallet top-ups and subscriptions are
paid through Razorpay, and its payment Inbound Webhook credits the Wallet. A
daily `billing` Job renews Plans and add-ons.

### M13 — Public API, Outgoing Webhooks and SDK

**Design.** API Keys are generated randomly, shown once and stored only as a
SHA-256 hash. Each key carries a list of Scopes (for example `messages:send`,
`campaigns:write`, `contacts:read`); `requireScope` middleware guards each of the
68 endpoints. Rate limits are layered: 600 requests/min per IP before key
lookup, 300/min per key, and for sends 60/min per key with at most 10/min to the
same recipient. Outgoing Webhooks deliver Workspace events to a registered URL
(refused unless it resolves to a public address, which prevents server-side
request forgery), signed with a per-Workspace secret and retried on a backoff
schedule. The **SDK** (`npm install inboxly`) maps all 68 endpoints to
functions, converts HTTP errors to typed exceptions, retries `429` responses
using `Retry-After`, and retries `5xx` and network errors only for idempotent
methods (`GET`, `PUT`, `DELETE`), so a send is never duplicated.

**Fig. 9.6 — Public API request path**

```mermaid
sequenceDiagram
  participant C as Client app (SDK)
  participant A as API
  participant R as Redis
  participant DB as PostgreSQL
  participant M as Meta
  C->>A: POST /api/v1/public/messages (x-api-key)
  A->>R: IP limiter (600/min)
  A->>DB: find key by SHA-256 hash, check Workspace
  A->>R: key limiter (300/min), send limiter (60/min, 10/recipient)
  A->>A: requireScope('messages:send'), Zod validation
  A->>DB: claim Quota / Wallet
  A->>M: send Message
  alt accepted
    A-->>C: 200 {message id}
  else rejected
    A->>DB: refund
    A-->>C: 4xx typed error
  end
```

### M14 — Analytics

**Design.** Aggregations over Messages and Recipients compute sent, delivered,
read and failed counts and rates per Campaign and per period (`days`
parameter), plus chat and audience statistics, visualised with Recharts.

---

<a id="10-results"></a>
## 10. Results

All values below were measured, not estimated. Percentages are given to two
decimal places.

**TABLE 10.1 — Automated test results**

| Suite | Total | Passed | Failed | Skipped | Pass rate (of executed) | Pass rate (of total) |
|---|---|---|---|---|---|---|
| Backend unit + integration | 894 | 853 | 0 | 41* | **100.00 %** | 95.41 % |
| Prisma schema canonical check | 11 | 11 | 0 | 0 | **100.00 %** | 100.00 % |
| OTP scope tests | 3 | 3 | 0 | 0 | **100.00 %** | 100.00 % |
| Frontend unit | 45 | 45 | 0 | 0 | **100.00 %** | 100.00 % |
| SDK unit | 12 | 12 | 0 | 0 | **100.00 %** | 100.00 % |
| **All suites** | **965** | **924** | **0** | **41** | **100.00 %** | **95.75 %** |

\* The 41 skipped tests require a live PostgreSQL database and skip themselves
(`# SKIP database unavailable`) by design when run without one; none failed.
Failure rate across all executed tests: **0.00 %**.

**Fig. 10.1 — Test outcome distribution (all 965 test cases)**

```mermaid
pie showData
  title Test outcomes (n = 965)
  "Passed" : 924
  "Skipped (needs live DB)" : 41
  "Failed" : 0
```

**TABLE 10.2 — Live deployment measurements** (10 sequential HTTPS requests per
endpoint from the development machine over the public internet, server already
warm)

| Probe | Expected | Success | Median | Mean |
|---|---|---|---|---|
| `GET /api/v1/health` (liveness) | 200 | 10/10 = **100.00 %** | 0.393 s | 0.500 s |
| `GET /api/v1/public/me` with an invalid key (full auth path: rate limiter → key hash → database lookup) | 401 | 10/10 = **100.00 %** | 1.671 s | 1.677 s |
| SDK installed from npm, `me()` with an invalid key | `AuthenticationError` | 1/1 = **100.00 %** | — | — |

Interpretation: 100.00 % of probes returned the expected status. The higher
latency of the authenticated path reflects two network round trips from the
application host to the managed Redis and PostgreSQL services.

**TABLE 10.3 — Design-level quantitative results**

| Property | Value | Percentage |
|---|---|---|
| Public API endpoints covered by SDK functions | 68 of 68 | **100.00 %** |
| Campaign send spacing vs Meta Tier-1 limit | ≤240 of ≈250 Messages/min | **96.00 %** of the limit (4.00 % safety margin) |
| Frontend JavaScript size after gzip | 367,077 B of 1,403,342 B | **73.84 %** reduction |
| JavaScript needed for first load (entry + React chunks) | 79,754 B of 367,077 B (gzip) | **21.73 %** of total; 78.27 % deferred via 38 lazy chunks |
| Frontend production build time | 16.51 s (Vite 7) | — |
| Queues with automatic retry + exponential backoff | 8 of 8 | **100.00 %** |
| Test cases whose names target a security property (signature, enumeration, isolation, PKCE, scope, SSRF, revocation, rate limit) | 36 of 853 executed backend tests | 4.22 % |

**Metrics not yet measured.** AI Agent answer accuracy and Campaign
delivery/read rates depend on live traffic, which this evaluation did not
include. To report them, use the methods below and do not publish values until
they are measured:

- *AI Agent answer accuracy (%)* = correct answers ÷ total questions, on a fixed
  set of ≥ 50 questions written from the knowledge base, judged by two team
  members.
- *Delivery rate (%)* = `DELIVERED + READ` ÷ `SENT` Recipients; *read rate (%)* =
  `READ` ÷ `DELIVERED + READ`, from the Analytics module after a real Campaign.

---

<a id="11-testing"></a>
## 11. Testing

### 11.1 Software development model

**Model used: Iterative and Incremental (Agile-based).** The system was developed
in short increments, each producing a working, tested version that was refined
in the next iteration.

Evidence from version control: 21 commits from **10 to 18 October 2026** by two
contributors, each one a self-contained increment — for example the baseline
platform, then theme and icon redesign, then feature removal (Integrations,
Intent Matching), then Email Campaigns with AI rewrite, then Public API
expansion, then authentication hardening, then the SDK. Each increment was
validated by the automated suite before the next began.

**Fig. 11.1 — Iterative and incremental model as applied**

```mermaid
flowchart LR
  P["Plan increment"] --> D["Design"] --> I["Implement"] --> T["Test<br/>(node:test suites)"] --> R["Review / deploy<br/>(Render)"] --> P
```

**TABLE 11.1 — Increments delivered**

| Increment | Date | Content |
|---|---|---|
| 1 | 10 Oct 2026 | Baseline platform, test harness on Node 20/22, light theme, Lucide icon system |
| 2 | 11 Oct 2026 | Removal of Integrations and Intent Matching modules; new branding; Email Campaign module with LLM rewrite and live preview |
| 3 | 12–13 Oct 2026 | Public API extended to Campaigns, Email Campaigns and WhatsApp features; Campaign refinements |
| 4 | 16 Oct 2026 | Secure cookies, schema-drift repair |
| 5 | 17–18 Oct 2026 | Node.js SDK, npm publication, documentation |

### 11.2 Testing strategy

**TABLE 11.2 — Test levels**

| Level | Scope | Tooling | Example |
|---|---|---|---|
| Unit | Pure functions and services with mocked dependencies | `node:test`, module mocks | phone normalisation, Template parameter validation, AES-GCM round trip |
| Integration (HTTP) | Express routers end to end with mocked I/O | `node:test` + in-process server | Public API scope enforcement, CRM route smoke tests |
| Concurrency / regression | Race conditions and recovery | `node:test` | Workflow Run claim race, Campaign recovery, per-key locks |
| Security | Authentication and isolation properties | `node:test` | HMAC signature rejection, account enumeration, tenant isolation, PKCE |
| Schema | Database schema matches canonical migrations | `node:test` | Prisma schema canonical test |
| Client | SDK request building, retries, errors | `node:test` with fake `fetch` | 429 retry with `Retry-After`; no retry on POST 5xx |
| System (manual) | Deployed system | curl, SDK from npm | Health and authentication probes (Table 10.2) |

A guard (`backend/tests/setup.mjs`) loads `backend/.env.test` and refuses to run
against any non-local database, so tests can never modify production data.

**TABLE 11.3 — Distribution of backend test files by layer**

| Layer | Test files | Share |
|---|---|---|
| Services | 61 | 57.55 % |
| Library (crypto, rate limits, Meta client, …) | 22 | 20.75 % |
| Middleware | 7 | 6.60 % |
| Validators | 5 | 4.72 % |
| Routes (HTTP) | 4 | 3.77 % |
| Controllers | 4 | 3.77 % |
| Queues | 2 | 1.89 % |
| Workers | 1 | 0.94 % |
| **Total (src)** | **106** | **100.00 %** |

**TABLE 11.4 — Representative test cases**

Each row quotes the name of an automated test that passed in the run reported
in Table 10.1.

| ID | Module | Test case (automated test name) | Expected | Result |
|---|---|---|---|---|
| TC-01 | M4 | "a signature made with another secret is a 401" | 401, event not queued | Pass |
| TC-02 | M4 | "a valid signature over a different body is a 401 (signature binds the raw bytes)" | 401 | Pass |
| TC-03 | M1 | "login: no account and no password both fail as invalid credentials" | Identical error; no account enumeration | Pass |
| TC-04 | M2 | "another workspace’s campaign is a 404" | Not found (tenant isolation) | Pass |
| TC-05 | M1 | "a wrong verifier is refused and does not burn the code" | PKCE exchange rejected | Pass |
| TC-06 | M7 | "an unrelated second job for a RUNNING campaign is refused" | No second send loop | Pass |
| TC-07 | M7 | "a RUNNING campaign whose job is gone is re-queued as a resume, and its orphaned SENDING rows released" | Crash recovery | Pass |
| TC-08 | M9 | "a pass that dies part-way is recovered from its last checkpoint, not from the start" | Run resumed from checkpoint | Pass |
| TC-09 | M9 | "two replies racing for the same waiting run advance it once" | Exactly one advance | Pass |
| TC-10 | M5 | "a free-form reply outside the window is refused locally and never reopens it" | Refused; Template required | Pass |
| TC-11 | M13 | "reading conversations does not allow replying" | Scope enforced | Pass |
| TC-12 | M2 | "a tampered GCM value is rejected, not silently altered" | Decryption fails | Pass |
| TC-13 | M13 | SDK: "retries a 429 honouring Retry-After, then succeeds" | Retried once, result returned | Pass |
| TC-14 | M13 | SDK: "retries a 5xx on GET but never on POST" | POST not retried | Pass |

---

<a id="12-advantages-and-disadvantages"></a>
## 12. Advantages and Disadvantages

**TABLE 12.1 — Advantages**

| Advantage | Technical basis |
|---|---|
| Reliability under failure | 8 Queues with retries and backoff; Campaign checkpointing and boot-time recovery; resumable Workflow Runs |
| No duplicate sends or charges | Atomic Recipient claiming, per-Contact Redis locks, persisted send markers, charge-once-at-launch with refunds |
| Strong security | HMAC-verified Inbound Webhooks, rotating refresh tokens, bcrypt (cost 12), AES-256-GCM secrets, hashed and scoped API Keys, SSRF-safe Outgoing Webhooks, failure-only rate limiting |
| Tenant isolation | Mandatory `workspaceId` scoping, verified by isolation tests |
| Unified data | Messaging, CRM and automation share one database, so events cross modules (Campaign reply → Lead → Workflow) |
| Grounded AI with graceful degradation | Hybrid retrieval; null-returning LLM calls with deterministic fallbacks |
| Integrable | 68-endpoint Public API and a dependency-free SDK published on npm |
| Horizontally separable | Workers can run as separate processes; all coordination goes through Redis |
| High test coverage of behaviour | 965 automated tests, 0 failures |

**TABLE 12.2 — Disadvantages and limitations**

| Limitation | Effect |
|---|---|
| Dependence on Meta's platform | Template approval, pricing and throughput are controlled by Meta |
| Free-tier hosting | The Render instance sleeps when idle; the first request can take up to ~1 min |
| Single-region data tier | Application-to-database round trips add latency (median 1.67 s on the authenticated path in Table 10.2) |
| LLM variability | Answer quality depends on the knowledge base and on the provider's quota |
| Shared-schema tenancy | Isolation relies on application-level scoping, not database-enforced row-level security |
| Throughput per WhatsApp Number | Capped at ≤240 Messages/min by design |
| Unmeasured live metrics | AI accuracy and delivery rates still need a live evaluation (Section 10) |

---

<a id="13-conclusion"></a>
## 13. Conclusion

Inboxly shows that the reliability and integration problems of WhatsApp Business
messaging can be solved with a queue-driven, multi-tenant architecture. Moving
every external or long-running operation into eight BullMQ Queues, with locks,
atomic claims and persisted checkpoints, makes Inbound Webhook processing
ordered and idempotent and makes Campaign dispatch rate-safe and crash-tolerant.
A single data model unifies messaging, CRM and automation, so a Campaign reply
can become a Lead, and a Deal-stage change can trigger a Workflow. The AI Agent
grounds LLM output in Workspace knowledge through hybrid retrieval and degrades
safely when the provider is unavailable. The system is deployed, exposes a
68-endpoint scoped Public API and a published SDK, and passes **100.00 %** of
its 924 executed automated tests (95.75 % of all 965, the remainder being
database-dependent tests skipped by design).

**Future scope.** (1) Database-enforced row-level security for tenant isolation;
(2) a live evaluation of AI Agent accuracy and Campaign delivery rates;
(3) separate scaling of Workers and multi-region data replicas;
(4) additional channels (Instagram, SMS) on the same Conversation model;
(5) load testing of Campaign throughput with multiple WhatsApp Numbers.

---

<a id="14-references"></a>
## 14. References

[1] H. Mustafa, K. M. Al-Tkhayneh, R. Imtiaz, S. A. Hadi, R. Al Qaruty, R. Abokhoza, and Z. K. Ellala, "The impact of using WhatsApp Business (API) in marketing for small business," in *Proc. 10th Int. Conf. Social Networks Analysis, Management and Security (SNAMS)*, Abu Dhabi, UAE, 2023, doi: 10.1109/SNAMS60348.2023.10375419.

[2] M. Adam, M. Wessel, and A. Benlian, "AI-based chatbots in customer service and their effects on user compliance," *Electronic Markets*, vol. 31, no. 2, pp. 427–445, 2021, doi: 10.1007/s12525-020-00414-7.

[3] M. A. Camilleri and C. Troise, "Live support by chatbots with artificial intelligence: A future research agenda," *Service Business*, vol. 17, no. 1, pp. 61–80, 2023, doi: 10.1007/s11628-022-00513-9.

[4] P. Lewis *et al.*, "Retrieval-augmented generation for knowledge-intensive NLP tasks," in *Advances in Neural Information Processing Systems*, vol. 33, 2020, pp. 9459–9474.

[5] J. Kreps, N. Narkhede, and J. Rao, "Kafka: A distributed messaging system for log processing," in *Proc. 6th Int. Workshop on Networking Meets Databases (NetDB)*, Athens, Greece, 2011.

[6] P. Dobbelaere and K. S. Esmaili, "Kafka versus RabbitMQ: A comparative study of two industry reference publish/subscribe implementations," in *Proc. 11th ACM Int. Conf. Distributed and Event-based Systems (DEBS)*, 2017, pp. 227–238, doi: 10.1145/3093742.3093908.

[7] C.-P. Bezemer and A. Zaidman, "Multi-tenant SaaS applications: Maintenance dream or nightmare?" in *Proc. Joint ERCIM Workshop on Software Evolution (EVOL) and Int. Workshop on Principles of Software Evolution (IWPSE)*, 2010, pp. 88–92.

[8] R. T. Fielding, "Architectural styles and the design of network-based software architectures," Ph.D. dissertation, Univ. of California, Irvine, CA, USA, 2000.

[9] M. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," IETF RFC 7519, May 2015.

[10] D. Hardt, Ed., "The OAuth 2.0 authorization framework," IETF RFC 6749, Oct. 2012.

[11] N. Sakimura, J. Bradley, and N. Agarwal, "Proof Key for Code Exchange by OAuth Public Clients," IETF RFC 7636, Sep. 2015.

[12] N. Provos and D. Mazières, "A future-adaptable password scheme," in *Proc. USENIX Annual Technical Conf., FREENIX Track*, 1999.

[13] M. Dworkin, "Recommendation for block cipher modes of operation: Galois/Counter Mode (GCM) and GMAC," NIST Special Publication 800-38D, Nov. 2007.

[14] C. Larman and V. R. Basili, "Iterative and incremental development: A brief history," *Computer*, vol. 36, no. 6, pp. 47–56, Jun. 2003.

[15] T. DeMarco, *Structured Analysis and System Specification*. Englewood Cliffs, NJ, USA: Prentice-Hall, 1979.

[16] Meta Platforms, Inc., "WhatsApp Business Platform — Cloud API documentation." [Online]. Available: https://developers.facebook.com/docs/whatsapp/cloud-api

[17] BullMQ, "BullMQ documentation." [Online]. Available: https://docs.bullmq.io

[18] WHATWG, "HTML Living Standard — Server-sent events." [Online]. Available: https://html.spec.whatwg.org/multipage/server-sent-events.html

> References [1]–[7] were checked against the publishers' records on 17 Oct 2026
> (IEEE, Springer, NeurIPS, ACM). Cite [14] in the Testing section (development
> model) and [15] in the Architecture section (DFD notation).

---

## Appendix A — Presentation style guide

**Template.** Use the official EDI (or VIT) slide template. Do not mix
templates.

**TABLE A.1 — Formatting rules (apply to every slide)**

| Element | Rule |
|---|---|
| Font family | One family throughout (e.g. Calibri or the template's font) |
| Slide title | 32 pt, bold, left-aligned, same position on every slide |
| Body text | 20 pt (minimum 18 pt), left-aligned, at most 6 bullets per slide |
| Table text | 14–16 pt, header row bold |
| Figure caption | Below the figure, centred, 14 pt: **"Fig. n. Caption."** |
| Table caption | Above the table, centred, 14 pt: **"TABLE n — Caption"** (IEEE style) |
| Numbers | Accuracies and results always as percentages with two decimals (e.g. 95.75 %) |
| Terms | Only the terms in Table 1.1 |
| Slide footer | Project title · team · slide number, identical on every slide |

**TABLE A.2 — Slide plan (mandated sequence)**

| Slide(s) | Section | Source in this document | Visual |
|---|---|---|---|
| 1 | Information | §0, Table 0.1 | Title layout |
| 2 | Introduction | §2, Table 2.1 | System-at-a-glance table |
| 3 | Problem Statement | §3 | Five numbered problems |
| 4 | Aim | §4 | One sentence |
| 5–6 | Objectives | §5, Table 5.1 | Module-wise objective table (split over two slides) |
| 7–8 | Literature Review | §6, Table 6.1 + research gap | Survey table |
| 9 | Technologies | §7, Table 7.1 | Stack table or layered logo diagram |
| 10–13 | System Architecture (DFD) | §8, Figs. 8.1–8.6 | Architecture, DFD L0, L1, L2 |
| 14–23 | Methodology | §9, M1–M14, Figs. 9.1–9.6 | One slide per major module: description + workflow figure |
| 24–25 | Results | §10, Tables 10.1–10.3, Fig. 10.1 | Results tables, pie chart |
| 26–27 | Testing | §11, Fig. 11.1, Tables 11.2–11.4 | Development model diagram, test tables |
| 28 | Advantages / Disadvantages | §12 | Two-column table |
| 29 | Conclusion | §13 | Summary + future scope |
| 30 | References | §14 | IEEE list |

All 14 figures are already exported as high-resolution PNGs (white background,
3× scale) in [`figures/`](figures), named by figure number (for example
`fig-8-3-dfd-level-0.png`). These landscape versions are for the slides; the
**portrait, black-and-white versions for the two-column IEEE article** are in
[`figures/ieee/`](figures/ieee), with a table of recommended print widths. The Mermaid source blocks in this file also render on
GitHub; to restyle a figure in the template's colours, paste its block into
https://mermaid.live and export again.

---

## Appendix B — IEEE article skeleton

Use the IEEE conference template (two-column, Times New Roman 10 pt). Take
figures from [`figures/ieee/`](figures/ieee): they are laid out to fit one
column, and its README gives the width to insert each one at.

**Title.** Inboxly: A Queue-Driven Multi-Tenant Platform for WhatsApp Business
Messaging with Integrated CRM, Workflow Automation and Retrieval-Augmented AI

**Abstract (draft, ~200 words).** Businesses increasingly use WhatsApp to
communicate with customers, but the Meta WhatsApp Business Cloud API leaves
reliability, throughput control, data integration and automation to the
implementer. This paper presents Inboxly, a multi-tenant web platform that
addresses these problems with a queue-driven architecture. Inbound Webhooks are
authenticated with HMAC-SHA256 and processed through Redis-backed BullMQ Queues
with per-contact locks, giving ordered, idempotent handling; bulk Campaigns are
dispatched by a rate-limited worker with atomic recipient claiming, charge-once
billing, and crash recovery. A shared PostgreSQL data model integrates
messaging with a CRM, enabling event chains such as Campaign reply to Lead to
automated Workflow. A graph-based Workflow engine supports persisted, resumable
runs with delays and reply waits, and an AI Agent grounds Google Gemini
responses in tenant knowledge through hybrid embedding-and-lexical retrieval
with deterministic fallbacks. The platform exposes a 68-endpoint scoped Public
API and a published Node.js SDK. The deployed system passes 100.00 % of 924
executed automated tests (95.75 % of 965, with database-dependent tests skipped
by design), and all live availability probes succeeded. The results show that
job-queue semantics, rather than log-based streaming, suit discrete messaging
workloads.

**Index Terms —** WhatsApp Business API, message queue, BullMQ, multi-tenant
SaaS, customer relationship management, workflow automation,
retrieval-augmented generation, REST API.

**TABLE B.1 — Article sections**

| Section | Content source |
|---|---|
| I. Introduction | §2, §3, contributions list from §5 |
| II. Related Work | §6 |
| III. System Architecture | §7, §8 (Figs. 8.1, 8.4) |
| IV. Methodology | §9 (M4, M7, M9, M10 in depth; others briefly) |
| V. Results and Evaluation | §10, §11.2 |
| VI. Discussion | §12 |
| VII. Conclusion and Future Work | §13 |
| References | §14 |

Suggested contributions list for Section I: (1) a queue-driven processing
design that makes WhatsApp traffic ordered, idempotent and crash-tolerant;
(2) an integrated messaging–CRM–automation data model; (3) a resumable Workflow
engine with reply waits; (4) a hybrid-retrieval AI Agent with graceful
degradation; (5) a scoped Public API and published SDK, with an evaluation of
965 automated tests.

---

## Appendix C — Report chapter mapping

**TABLE C.1 — Report chapters**

| Chapter | Title | Sections |
|---|---|---|
| — | Front matter: certificate, acknowledgement, abstract, contents, list of figures, list of tables, nomenclature | §0, Appendix B abstract, Appendix D, §1 |
| 1 | Introduction (background, problem statement, aim, objectives, scope) | §2–§5 |
| 2 | Literature Review | §6 |
| 3 | System Requirements Specification | [SYSTEM_REQUIREMENTS.md](SYSTEM_REQUIREMENTS.md) |
| 4 | System Design (architecture, DFDs, data model) | §7, §8 |
| 5 | Methodology and Implementation | §9 |
| 6 | Results | §10 |
| 7 | Testing (development model, strategy, test cases) | §11 |
| 8 | Advantages, Limitations, Conclusion and Future Scope | §12, §13 |
| — | References | §14 |

---

## Appendix D — List of figures and tables

**Figures:** 8.1 Layered system architecture · 8.2 Deployment diagram ·
8.3 DFD Level 0 · 8.4 DFD Level 1 · 8.5 DFD Level 2 (inbound events) ·
8.6 DFD Level 2 (Campaign dispatch) · 9.1 Login and token refresh ·
9.2 Inbound automation chain · 9.3 Campaign lifecycle · 9.4 Workflow Run
execution · 9.5 AI Agent pipeline · 9.6 Public API request path ·
10.1 Test outcome distribution · 11.1 Iterative and incremental model.

**Tables:** 0.1 Title slide information · 1.1 Uniform terminology ·
2.1 System at a glance · 5.1 Module-wise objectives · 6.1 Literature survey ·
7.1 Technology stack · 9.1 Workflow node types · 10.1 Automated test results ·
10.2 Live deployment measurements · 10.3 Design-level results ·
11.1 Increments delivered · 11.2 Test levels · 11.3 Test files by layer ·
11.4 Representative test cases · 12.1 Advantages · 12.2 Disadvantages ·
A.1 Formatting rules · A.2 Slide plan · B.1 Article sections · C.1 Report chapters.
