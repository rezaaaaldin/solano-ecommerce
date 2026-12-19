# SOLANO — Women's Streetwear E-Commerce & Live Ops Portal

[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=flat&logo=nextdotjs)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-20232A?style=flat&logo=react)](https://react.dev/)
[![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Node.js 22+ SQLite](https://img.shields.io/badge/Node.js_22%2B-node%3Asqlite-339933?style=flat&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-EA580C?style=flat)](./LICENSE)

**SOLANO** is a full-stack Indonesian women's streetwear e-commerce platform pairing a darkroom architectural **Acubi & Y2K Storefront** and pixel-locked **On-Model Try-On Studio** with a strictly role-isolated **Admin Operations Portal** featuring live order analytics, an interactive Leaflet Indonesia shipping map, and real-time Server-Sent Events (SSE) customer support.

![SOLANO Darkroom Storefront Hero](docs/screenshots/storefront-hero.png)

---

## Visual Tour

| Interactive 3D Exhibition & Lookbook Zine | Pixel-Locked On-Model Try-On Studio |
| :---: | :---: |
| ![3D Corridor and Interactive Flipbook](docs/screenshots/storefront-3d-exhibition.png) | ![On-Model Try-On Studio](docs/screenshots/tryon-studio.png) |
| **Darkroom Editorial Catalog & 3D Archive Rack** | **Split Spec Sheet Product Detail** |
| ![Storefront Catalog](docs/screenshots/storefront-catalog.png) | ![Product Detail Page](docs/screenshots/product-detail.png) |

---

## Core Capabilities

### Storefront (`/`, `/shop`, `/try-on`, `/checkout`, `/orders`, `/account`)
- **Darkroom Architectural Homepage (`/`):**
  - Full-bleed campaign hero with a 4-scene **35mm Filmstrip Switcher**.
  - **3D Perspective Wireframe Corridor** (*Lorong Siluet Drop 01*) showcasing 4 Acubi silhouettes with direct catalog filtering and Try-On deep links.
  - **Interactive 3D Lookbook Flipbook** (*SOLANO — Issue 01*) with CSS 3D page-turning physics and shoppable item specs on each spread.
  - **Frosted Fluted-Glass Fitting Preview** revealing lookbook combinations on pointer/focus interaction.
- **Dual-Mode Catalog (`/shop`):** Switch between an **Editorial Darkroom Grid** and an interactive **3D Stacked Sleeve Archive Rack**, with live silhouette, category, search, and price-sorting controls.
- **On-Model Try-On Studio (`/try-on`):** Layered 896×1200 pixel-locked outfit compositor combining tops, bottoms, and footwear (`36` mix-and-match looks), persistent saved looks, per-size selection, and 1-click full-outfit add-to-bag.
- **Indonesian Checkout & Live Order Tracking (`/checkout`, `/orders`):** Region-grouped Indonesian city selector (`27+` cities), dynamic courier calculation (`JNE`, `SiCepat`, `Paxel Same Day`, `GoSend Instant`), automatic free-shipping threshold (`Rp 1.500.000`), real-time SSE order status updates, and customer self-service 7-day size exchange requests.

### Role-Isolated Admin Operations Portal (`/admin`)
- **Strict Session Isolation:** Separate HMAC-SHA256 signed HTTP-only cookies (`solano_admin_session` vs `solano_customer_session`) enforced by Next.js Edge middleware ([src/middleware.ts](src/middleware.ts)) and API guards, with zero storefront links pointing to `/admin`.
- **Live Operations Overview (`/admin`):** Daily revenue, order volume, response-speed radial gauge, priority handover queue, and courier pickup timeline updated live over SSE.
- **Interactive Indonesia Order Map (`/admin/map`):** Leaflet map clustering live order distribution across Indonesian provinces and cities with time-range, month, status, and category filters.
- **Live Support Inbox (`/admin/inbox`):** Real-time customer concierge linked directly to orders with 1-click size-exchange approval that updates order status immediately.
- **Inventory, Orders & Customers (`/admin/orders`, `/admin/products`, `/admin/customers`):** Live per-size stock editing, product creation/toggling, order status progression, and `⌘K` global operational search.

---

## Architecture Overview

```mermaid
flowchart LR
  subgraph Client["Browser (Next.js App Router)"]
    SF["Storefront & Try-On Studio\n(solano_customer_session)"]
    AD["Admin Ops Portal & Leaflet Map\n(solano_admin_session)"]
  end

  MW["Edge Middleware\nHMAC-SHA256 /admin Guard"]
  API["Next.js Route Handlers\n/api/store/* • /api/admin/* • /api/support/*"]
  SSE["In-Memory Event Bus\n/api/events (SSE Realtime)"]
  DB[("Node.js Built-In SQLite\nnode:sqlite • WAL Mode")]

  SF --> API
  AD --> MW --> API
  API <--> DB
  API --> SSE
  SSE -. "Live order, inbox & map push" .-> SF
  SSE -. "Live ops toast & KPI refresh" .-> AD
```

---

## Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack), React 19, TypeScript 5
- **Styling & Motion:** Tailwind CSS v4, native CSS 3D Transforms (`perspective`, `preserve-3d`), Lucide React, `prefers-reduced-motion` support
- **Data Visualization:** Leaflet (`IndonesiaOrderMap`)
- **Database & Realtime:** Node.js built-in `node:sqlite` (WAL mode, zero external DB setup, auto-seeded) + Server-Sent Events (`/api/events`)
- **Auth & Security:** Scrypt password hashing, constant-time HMAC-SHA256 signed cookies, strict admin/customer session separation
- **Quality & CI:** End-to-end API/auth/checkout smoke test (`scripts/smoke-test.ts`) + GitHub Actions CI (`.github/workflows/ci.yml`)

---

## Local Development

> **Prerequisite:** **Node.js 22.5+** (required for built-in `node:sqlite`).

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Optional environment setup:**
   ```bash
   cp .env.example .env.local
   ```
   *(Works out of the box locally with a built-in dev fallback secret; always set `SOLANO_AUTH_SECRET` in production.)*
3. **Start the development server** (SQLite schema & realistic Indonesian demo data initialize automatically on first request):
   ```bash
   npm run dev
   ```
4. **Open in browser:**
   - **Storefront:** `http://localhost:3000`
   - **On-Model Try-On Studio:** `http://localhost:3000/try-on`
   - **Admin Ops Portal:** `http://localhost:3000/admin/login`

### Seeded Demo Accounts

| Portal | Route | Email | Password |
| :--- | :--- | :--- | :--- |
| Customer Storefront | `/account` | `nabila@contoh.id` | `solano123` |
| Admin Ops Portal | `/admin/login` | `ops@solano.id` | `solano2026` |

---

## Quality & Maintenance Scripts

```bash
npm run typecheck    # TypeScript strict check (tsc --noEmit)
npm run build        # Production Next.js build
npm run db:reset     # Delete local SQLite files to re-seed fresh demo data
# With the server running on http://127.0.0.1:3000:
npm run test:smoke   # End-to-end auth isolation, catalog, checkout & exchange test
```

## Deployment Notes

Because SOLANO uses an embedded local SQLite database (`node:sqlite` in `data/solano.db`) and an in-memory SSE event emitter, deploy it on a **persistent Node.js 22+ runtime** (such as Railway, Render, Fly.io, or a Docker VPS) with `SOLANO_AUTH_SECRET` and `NEXT_PUBLIC_SITE_URL` configured. To deploy on stateless serverless hosts (e.g. Vercel), swap `src/lib/db.ts` for a managed SQLite/Postgres service (such as Turso/LibSQL or Neon) and back SSE notifications with Redis Pub/Sub.

## License

Released under the [MIT License](./LICENSE).
