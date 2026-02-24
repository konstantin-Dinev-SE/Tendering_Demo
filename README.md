# SierraEcho Tendering

EU and Bulgarian public procurement platform — search, track, and respond to tenders from a single interface.

## 🚀 Live Demo

**[https://tendering-demo.vercel.app/](https://tendering-demo.vercel.app/)**

Open the link in any browser — no login required to browse tenders. To use Bulgarian procurement features (CAIS-EOP) a Qualified Electronic Signature (QES) is needed.

## What it does

Companies operating in Southeast Europe deal with two separate procurement systems that speak different formats and require different authentication. This platform unifies them:

| Source | Coverage | Auth |
|---|---|---|
| **TED (Tenders Electronic Daily)** | All EU + EEA member states | Anonymous — no setup required |
| **CAIS-EOP** | Bulgarian national procurement | Qualified Electronic Signature (QES) |

A single search returns results from both sources, normalised into a common format.

## Features

### Tender Discovery
- Unified search across TED (EU-wide) and CAIS-EOP (Bulgaria) simultaneously
- Filter by country (all 27 EU members + EEA), CPV code, value range, deadline, and source
- Paginated results with tender cards showing key details at a glance

### Offers & Bidding
- Create and manage offers against open tenders
- Full offer lifecycle: Draft → Validated → Submitted → Accepted / Rejected / Withdrawn
- New offer wizard linked directly from a tender

### Contracts
- Contract registry with detail view per contract
- Payment schedule tracking per contract
- Links back to the originating tender and offer

### Documents
- Document management tied to tenders, offers, and contracts
- File upload and retrieval via the CAIS-EOP documents API

### Nomenclature
- CPV (Common Procurement Vocabulary) code browser
- Used for filtering tenders and classifying offers

### Settings & Configuration
- CAIS-EOP API credentials and endpoint configuration
- Organisation profile setup
- Test environment support (`testeop.uslugi.io`) before going live

## Tech stack

- **Next.js 15** (App Router)
- **TypeScript**
- **Tailwind CSS** + **shadcn/ui**
- **TanStack Query** for data fetching and caching
- **Vitest** for unit tests

## Running locally

```bash
npm install
cp .env.example .env.local   # fill in CAIS-EOP credentials if needed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

TED search works immediately — no credentials needed.  
CAIS-EOP requires a Qualified Electronic Signature (QES) registered on [testeop.uslugi.io](https://testeop.uslugi.io) for the test environment.

## API routes

| Route | Description |
|---|---|
| `/api/ted` | TED search proxy |
| `/api/search` | Unified search (TED + CAIS-EOP) |
| `/api/tenders` | CAIS-EOP tender listing |
| `/api/offers` | Offer CRUD |
| `/api/contracts` | Contract listing and detail |
| `/api/docs` | Document management |
| `/api/nomenclature` | CPV code lookup |
| `/api/organizations` | Organisation profile |
| `/api/auth` | CAIS-EOP authentication |
| `/api/config` | Platform configuration status |

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
