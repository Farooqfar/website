# A&N Website: Project Memory

@AGENTS.md

> **Claude, read this first in every session.** This file is the project's memory.
> 1. Read **Progress Log** and **Next Steps** before doing anything, and continue from there. Don't start from zero.
> 2. When a meaningful piece of work is finished, and always before the session ends, add a dated entry to **Progress Log** (what was done, decisions made, anything left half-done) and update **Next Steps**.
> 3. Keep entries short. Record decisions and their reasons, not code that is already in the repo.

---

## Project

- **What:** B2B and retail e-commerce site for **A&N Trimmings** (est. 1968), a UK supplier of trims and fasteners to manufacturers, designers and brands. They stock YKK zips, Coats threads, VELCRO® Brand fasteners and ribbons, plus metal and plastic fasteners, cords, elastics and master colour cards, and make some products to order (zips cut to length, colour-matched threads).
- **Who buys:** manufacturers, fashion houses, workwear and uniform makers, and other trade buyers on trade accounts (trade pricing and credit terms), plus retail customers.
- **Location:** `E:\AN_Website` (renamed from `E:\A&N_Website` on 2026-12-05 because the `&` broke npm on Windows)
- **Package name:** `an-website`
- **Git:** local repo on branch `main`. No commits and no GitHub remote yet.

## Design source (approved by the client on 2026-12-04)

The Figma designs are the spec: build them exactly and don't redesign unless the client asks.

| Design | Figma file key | Notes |
|---|---|---|
| Homepage | `1YpskL6fOPIhPfwJ5xjvcv` | Frame `1:2` has the new header with the original stepped hero. Frame `4013:2` has the new header with a full-bleed cover hero (the hero itself is node `4013:32`). The client chose the cover hero on 2026-12-07 (built in Session 8). The header is node `4006:2` and is the same in both. |
| Admin dashboard | `miuqeRFvsRbvmgcq3YFyn7` | Page "Admin design" holds the screens. Page "Prototype — Desktop" is the clickable demo. |
| Catalog, product list, product page | *(links still needed)* | Approved, but the file links aren't recorded here yet. |

**Brand rules**
- Navy `#0B2A5B` is the brand colour.
- Montserrat is the only typeface.
- Cards, images, buttons and panels have square corners. The exceptions, taken from the design, are the search pill, the round cart button and the avatars.
- Storefront line icons are 1.33 to 1.6 stroke.
- The admin is white and minimal and uses Solar linear icons.
- Copy is in UK English. The line "Trade accounts get trade pricing and 30-day terms" still needs the client to confirm the terms.

## Agreed project plan (from the signed proposal)

- **18 weeks:**
  - weeks 1–2: requirements
  - weeks 3–9: backend, product data, pricing engine and B2B
  - weeks 10–13: AI agents
  - weeks 14–18: testing, client acceptance testing and launch
- **Stack:**
  - this Next.js app is the frontend, with Three.js / React Three Fiber for 3D product views;
  - a NestJS API;
  - PostgreSQL with pgvector;
  - Redis;
  - S3 storage;
  - hosting in the UK or EU;
  - AI agents in Python with LangGraph and the OpenAI API (the provider is still open).
- **Acceptance rule:** prices shown must match A&N's reference price list exactly. The zipper compatibility register is the single source for what fits what.

## Tech stack

| Area | Choice |
|---|---|
| Framework | Next.js 16.5 (App Router, `src/` dir, Turbopack) |
| UI | React 19.3, React Compiler on |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4. There is no `tailwind.config` file: theme tokens live in `src/app/globals.css` under `@theme` |
| Animation | GSAP + `@gsap/react` (`useGSAP`). All GSAP plugins are free and ship in the `gsap` package (ScrollTrigger, SplitText, etc.) |
| Smooth scroll | Lenis (`lenis/react`), driven by GSAP's ticker |
| Data fetching | TanStack Query v5 (server prefetch + `HydrationBoundary`, `queryOptions` in `lib/query/options.ts`) |
| Validation | zod v4, shared by the API routes and the client |
| Hover effects | React Bits components copied into `components/reactbits/` (GlareHover, Magnet, ClickSpark) |
| Lint | ESLint + `eslint-config-next` |

`next.config.ts` turns on `cacheComponents`, `reactCompiler` and `partialPrefetching`.

## Commands

```
npm run dev      # dev server at http://localhost:3000
npm run build    # production build (run it to check for errors)
npm run start    # serve the production build
npm run lint     # ESLint
```

## Folder structure

```
src/
  app/                  routes (App Router): layout.tsx, page.tsx, globals.css
    collections/[category]/[collection]/   category and product list pages
    products/ products/[slug]/             all products / search, product page
    basket/ compare/                       session pages (not designed yet)
    api/                route handlers: catalogue GETs, session/basket/saved/compare/quotes/reviews writes
  components/
    layout/             SiteHeader, SiteFooter, BasketButton, BackToTop
    sections/           homepage sections: Hero.tsx (placeholder)
    shop/               category + product list pieces (sidebar, grid, cards, filters, skeletons)
    product/            product page pieces (gallery, buy box, configurator, tabs, reviews, compare bar)
    motion/             Reveal, SplitHeading, PressFeedback (shared GSAP motion)
    reactbits/          vendored React Bits components (lint rule relaxed, see eslint.config.mjs)
    ui/                 small reusable pieces: Button, Select, Dialog, Field, Toaster...
    providers/          QueryProvider (TanStack), SmoothScroll (Lenis + GSAP)
  config/site.ts        site name, nav, footer and shop-menu links: edit text here
  hooks/                useShop (session + mutations), useProductList, useHydrated
  lib/
    gsap.ts             the ONLY place GSAP plugins are registered
    catalog/            sample catalogue data, types, query parsing, pricing, cached service
    query/              TanStack keys, options, server dehydrate helper
    api/client.ts       browser fetch helpers (same-origin, timeout, CSRF header)
    server/             server-only: signed session cookie, CSRF, guards, shop logic
    session/types.ts    session shapes and zod request schemas
  types/                shared TypeScript types
public/
  images/  fonts/  videos/
.githooks/pre-commit    blocks committing any .env file
.env                    real secrets (git-ignored)
.env.example            same keys, empty values (committed)
```

## Conventions

- **GSAP:** import `gsap`, `ScrollTrigger`, `SplitText` and `useGSAP` from `@/lib/gsap`, never from `"gsap"` directly.
- **Animate inside `useGSAP(() => { ... }, { scope: ref })`** in a `"use client"` component. It cleans up automatically. Don't use a bare `useEffect` for GSAP.
- **Lenis:** one instance only, mounted by `SmoothScroll` in `layout.tsx`. Don't create another. To control it, use `useLenis()` from `lenis/react` (e.g. `lenis.scrollTo("#contact")`).
- **Server Components by default.** Add `"use client"` only for interactivity or animation, and keep those components small.
- **Text and links** shared across the site go in `src/config/site.ts`.
- **Imports:** use the `@/` alias (`@/*` → `src/*`).
- **Next.js 16 is newer than most training data.** Before using an unfamiliar API, check `node_modules/next/dist/docs/` (see AGENTS.md).
- **Dynamic routes: never `await params` (or `searchParams`) at the top of a page.** Partial Prefetching needs one App Shell per route, so pass the promise to a child inside `<Suspense>` with a skeleton that matches the layout. Listed paths from `generateStaticParams` still prerender fully. Trade-off: `notFound()` inside Suspense gives a 200 with `noindex` (a soft 404) for unknown slugs.
- **Every write goes through `guardWrite()`** in `lib/server/security.ts` (same origin, rate limit, session, CSRF) and `readJson()` (JSON only, 16 KB, zod). On the client, use the mutation hooks in `hooks/useShop.ts`; they send the CSRF token and retry once with a fresh session.
- **Scroll reveals:** wrap lists in `motion/Reveal` and mark items `data-reveal`. For lists that change, pass `replayKey` built from the rendered ids, not from the request.
- **Cursor:** `globals.css` gives every link, button, label and `[role=button]` the pointer cursor; disabled controls get `not-allowed`. Button presses animate through the global `PressFeedback` (opt out with `data-press="off"`).
- **Admin pages** (`src/app/admin/(dashboard)`): a server component inside `<Suspense fallback={<AdminSkeleton />}>` that calls `requireAdminPage(path, area)` and shows `<NoAccess>` when the role can't see the area. `[id]` pages use `export const instant = false` and static `metadata` (no `generateMetadata`). Read the clock with `requestTime()` from `lib/server/admin.ts`, not `Date.now()` (the React purity lint rule).
- **Admin writes** go through `adminWrite()` (guardWrite + role check) and end with `expire(cacheTags.…)`, so the storefront shows the change on the next request. On the client use `useAdminAction`; when the toast depends on the action, call `toast.success` in `onSuccess` (the `success` option captures render-time state).
- **Store data** lives in `.data/store.json` (git-ignored) until the database arrives. `lib/server/seed.ts` builds it; bump `STORE_VERSION` to reseed (this wipes local changes, and the live Redis copy too). The folder comes from `lib/server/data-dir.ts`: on Vercel or AWS Lambda it is the temp folder instead (the app folder is read-only there). If the folder can't be written at all, the store keeps its data in memory rather than failing. Never write files anywhere else on the server.
- **Redis (live site):** when `KV_REST_API_URL` and `KV_REST_API_TOKEN` are set (Vercel's Upstash integration), the store is one JSON value in Redis (`an:store`, revision in `an:store:rev`) and sessions are `an:session:<id>` (`lib/server/redis.ts`, plain fetch to the REST API). Locally they are empty, so the file and in-memory sessions are used.
  - `readStore()`, `mutateStore()`, `getCatalog()`, `catalogProduct()`, `listDiscount()` are **async**: always `await` them. With data already in hand use `catalogFrom(data)`, `productIn(data, slug)` or `discountIn(data, list)`.
  - A `mutateStore()` callback must be synchronous and only change its draft: with Redis it can run again if another server saved first.
  - API routes change the session object in place; `handle()` saves changed sessions to Redis when the route finishes (`withSessionSaving` in `session.ts`). Every API route that touches the session must go through `handle()`.
- **Fixed overlays inside the admin top bar** must be portalled to `<body>`: the bar's `backdrop-blur` makes it the containing block for `position: fixed`.
- **Admin grids** start with `grid-cols-[minmax(0,1fr)]` so wide tables scroll inside their card instead of widening the page on phones.
- **Table scrollers** (`overflow-x-auto` around a table) also need `relative`. Without it, `sr-only` labels inside the table escape the scroller and widen the page on phones.
- **Homepage hero sizes** live in `HomeHero.module.css` as Figma pixels times `--hu`. Change them there, not with `lg:`/`xl:` classes in the component. `--header` there must match the header's height (124px from 1280px, 156px below).
- **Hero photos** are `hero.slides` in `config/home.ts`. They change with the custom Swiper "shutters" effect (`components/home/shuttersEffect.ts`); `HeroSlider` runs its own autoplay timer. Don't add Swiper's Autoplay module: it reads the clock when Swiper is created, which happens during the server render, and Next.js refuses that ("unstable value `new Date()`").
- **Fade on scroll:** wrap content in `reactbits/FadeContent` (GSAP + ScrollTrigger). Its hidden start state is the `[data-fade-content]` rule in `globals.css`, so content shows without scripts and with reduced motion.
- **Catalogue reads** on the server go through `getCatalog()` / `catalogProduct()` in `lib/catalog/source.ts` (the sample data merged with categories, sub-categories and products added in the admin), or through `lib/catalog/service.ts` for the storefront. Don't import `products` or `categories` from `data.ts` in pages or routes: those are the sample data only.

## Secrets / .env rules (important)

- `.env` holds real values and is git-ignored. **Never commit or push it, and never copy its values into code, docs or chat.**
- `.env.example` lists the same keys with empty values and is committed. **When you add a variable, add it to both files.**
- `NEXT_PUBLIC_*` variables are sent to the browser, so secrets never go in them.
- Two layers of protection: `.gitignore` (`.env*` except `.env.example`) and the pre-commit hook in `.githooks/`. Git only uses the hook after `git config core.hooksPath .githooks`. That is done in this repo; **after a fresh clone, run it again.**

## Known gotchas

- **Never put `&` in this project's path.** On Windows, `cmd.exe` reads `&` as "run another command", which broke npm's `.cmd` shims. The folder was renamed to `E:\AN_Website` and the scripts went back to plain `next dev`, `next build` and `eslint`.
- `npm install` is slow on this machine (the first install took about 15 min), so run it in the background.
- **Vercel** (`aandn.vercel.app`, deployed from GitHub `Farooqfar/website`):
  - `SESSION_SECRET` (32+ characters) must be set in the Vercel project's Environment Variables, or every page that uses the session fails in production;
  - Upstash Redis is connected to the Vercel project (Production and Preview), which gives every server the same sessions, baskets, orders, accounts and admin changes. Without it each Vercel server has its own memory and temp folder, so baskets emptied at checkout (seen on 2026-12-06);
  - admin uploads still go to each server's `/tmp`, so an uploaded picture may not show until object storage is added;
  - demo sign-ins are off in production. The GitHub repo is public, so `DEMO_PASSWORD` in `seed.ts` is visible to anyone: never turn demo sign-ins on in production. The live admin signs in with `ADMIN_EMAIL` and `ADMIN_PASSWORD` (Vercel variables, see `lib/server/owner.ts`); the first sign-in creates that super admin account;
  - a live store starts with no staff, orders or quotes (the production seed leaves them out).
- `.claude/launch.json` has a `dev` config (port 3000) for Claude's browser preview. If port 3000 is already taken by this app's own dev server, open http://localhost:3000 directly instead of starting a second one.

---

## Progress Log

### 2026-12-04: Session 1, project setup
- Created the Next.js 16.5 app (TypeScript, Tailwind v4, App Router, `src/`, ESLint). It was generated in a subfolder and moved to the root because of the `&` in the folder name.
- Installed `gsap`, `@gsap/react`, `lenis`.
- Added the folder structure above, `lib/gsap.ts` (plugin registration), `SmoothScroll` provider (Lenis + GSAP ticker + ScrollTrigger sync), `config/site.ts`, and a placeholder `Hero` (SplitText line reveal) on the home page.
- Removed the create-next-app demo page and SVGs.
- Created `.env` / `.env.example`, made `.gitignore` ignore all env files except the example, added the pre-commit hook (tested: it blocks a staged `.env`), ran `git init` (branch `main`). No commits yet.
- Hit the `&` path bug (see Known gotchas) and switched the npm scripts to call Node directly.
- Verified: `npm run lint` clean, `npm run build` passes, and the dev server renders the hero with Lenis active and the SplitText line reveal working.

### 2026-12-05: Session 2, brand basics and site header
- Renamed the folder to `E:\AN_Website` and put the npm scripts back to plain `next dev`, `next build` and `eslint`. Filled in the Project, Design source and plan sections above.
- **Brand tokens** live in `globals.css` `@theme`: `navy`, `navy-hover`, `blue`, `star`, `ink`, `body`, `muted`, `surface`, `line`, `line-strong`, plus `px-gutter` (48px) and `max-w-site` (1440px). Montserrat replaced Geist and is self-hosted through `next/font/local` (`src/app/fonts`). Dark mode was dropped because the designs are light only.
- **UI pieces:**
  - `ui/Container`: page width and edges.
  - `ui/Button`: 52px, square corners, `primary` or `secondary`, with an optional arrow. It renders as a Link when it gets `href`.
- **Header** built from Figma node `4006:2`:
  - `layout/SiteHeader` (server component).
  - `AnnouncementBar`: the offers cycle with the arrows, with no autoplay.
  - `HeaderSearch`: Next `<Form>` going to `/search?q=`. Pressing "/" focuses it.
  - `MobileMenu`: used below 1280px; it stops Lenis while open and closes with Escape.
  - Logo and icons were downloaded from Figma into `public/images/brand` and `public/icons`.
  - Header text and links live in `config/site.ts`.
- **Layout by width:**
  - 1440px and up: the exact design, with 32px nav gaps and a 280px search field.
  - 1280 to 1439px: 24px nav gaps and a 200px search field.
  - Below 1280px: menu button, centred logo and basket in one row, with search on a full-width row underneath.
- **Placeholders to replace:**
  - `lib/cart.ts` `getCartCount()` returns 0, which hides the badge. Wire it to the basket in weeks 3–9.
  - The second announcement message ("Zips cut to length…") is written by Claude, not taken from the design. Confirm it with the client.
  - Every nav and help link goes to a planned route that doesn't exist yet, so they 404.
- Verified in the browser at 1440, 1280 and 375. At 1440 every measured position matches the Figma frame. The offer arrows, the "/" shortcut, search submit and the mobile menu all work, with no sideways scroll and no console errors. Lint is clean and the build passes.
- Claude's preview in the old `E:\AandN` session runs this app through the `an-website` config in `E:\AandN\.claude\launch.json` (`npm --prefix E:/AN_Website run dev`).

### 2026-12-05: Session 3, catalog, product list and product page
- **Pages** built from the approved designs: category (`/collections/[category]`), product list (`/collections/[category]/[collection]`), all products and search (`/products?q=&view=`), product page (`/products/[slug]`), plus plain basket and compare pages, `not-found` and `error`. Footer built (Figma node `2109:2`).
- **Data:** sample catalogue in `lib/catalog/data.ts` (5 categories, 13 collections, 54 products), read through `lib/catalog/service.ts` (`use cache` + `cacheLife('hours')` + tags). TanStack Query handles the client side: the server prefetches each list and hydrates it, filters/sort/page live in the URL (`history.pushState`), the next page is prefetched, reviews load with `useInfiniteQuery`.
- **Session and security:** signed httpOnly cookie (`SESSION_SECRET` in `.env`), CSRF token per session, same-origin and `Sec-Fetch-Site` checks, JSON-only bodies capped at 16 KB, zod validation (422 with field errors), per-IP rate limits, `no-store` on session responses, honeypots on forms, CSP and security headers in `next.config.ts`. Sessions and rate limits are in memory until Redis is added.
- **Motion:** GSAP hero settle and parallax, SplitText headings, scroll reveals, Flip reorder on the category sort, sliding tab and tier highlights, fly-to-basket, badge pop, compare bar slide, press feedback on every button, React Bits GlareHover on cards and Magnet + ClickSpark on the buy buttons. Everything respects reduced motion.
- **Verified in the browser (1280 and 375):** sort, price filter, pagination and URL sync; configurator validation; add to basket (201) with the header badge; save, compare bar, VAT toggle (PATCH), quote form (201), reviews "Show all". Guards checked by hand: missing or wrong CSRF 403, cross-site 403, missing Origin 403, form content-type 415, oversized body 413, bad input 422. Lint clean, build passes (93 pages).
- **Fixed during checks:** footer logo was navy on navy (now white); dynamic pages awaited `params` outside Suspense, which broke instant navigation (restructured, see Conventions); cards and reviews could stay hidden after a filter or "Show all" (Reveal rewritten); toasts covered the compare bar (now offset by `--dock-h`); JSON-LD `<` escape was a no-op.
- **Placeholders and decisions to confirm with the client:**
  - Sample reviews, social links and the sales email are placeholders. Replace before launch.
  - AI assistant panel, chat button and "Ask the assistant" links are left out until the AI phase. The 3D view tab shows a placeholder.
  - Montserrat is used on the product page too (the design used Inter there).
  - Price slider has two handles (the design shows one) and filters on ex-VAT prices.
  - Sidebar typos in the design ("Coat Threads", "Velocro") were corrected.
  - Pagination is 9 per page, so metal zippers show "1 / 3" (the design shows "1 / 4").
  - Industry, Black Friday, account and trade links go to planned routes that 404. Checkout is disabled.

### 2026-12-05: Session 4, storefront pages, accounts, checkout and the website admin
- **Storefront:** header and search fixes, Explore our Industry submenu and hover submenus, About us and Contact pages, Made to order (links to product pages), Logo development, Our Story timeline (1969 to 2027), slower testimonial marquee, Trusted-by spacing and icon rows, announcement bar slide animation. New this session: `/faqs` (published FAQs by category), `/guides` (live posts) and `/guides/[slug]`, `/blog/[slug]` (shared code in `lib/content/post-route.tsx`; unpublished posts 404).
- **Accounts and checkout:** retail login and registration (`/account/*`), B2B login and trade portal (`/trade/*`), checkout (`/checkout`, payments in test mode until a provider is connected), printable invoices (`/invoices/[id]`, prefix, footer and VAT number now come from Payments and VAT).
- **Website admin** (`/admin`, staff only, roles from `config/admin.ts`) built from the Figma admin crops: Overview, Orders, Quotations (editor, PDF at `/admin/quote-pdf/[id]`), Customers, Pricing, Products, 3D models, Content (posts, pages, FAQs, coupons, announcement bar, homepage hero), AI assistants, Reports, Staff and roles, Payments and VAT, Shipping zones, Settings, plus a slide-in menu below 1024px.
- **What updates the live site:** product edits (name, description, SEO, tiers, visibility), prices and price lists, coupons, announcement bar, hero, FAQs, posts, payment methods (checkout), VAT rate, shipping rates and free-delivery thresholds, dispatch cut-off, maintenance mode, stock display. "Hold new orders when overdue" now stops pay on account at checkout once an invoice is 14 days late.
- **Verified in the browser:** sign-in, order ship flow, quote send/accept/convert, customer pages, product edit reaching the storefront, reports CSV download, staff invite, role change and cancel, PayPal off and on (checkout options follow), shipping price change (checkout follows), maintenance mode on and off, FAQ add and delete (`/faqs` follows), unpublished post 404. No sideways scroll on any admin page at 375px. Lint clean.
- **Placeholders and gaps to confirm:**
  - Email isn't connected: staff invites show the link in development only (production logs a warning), and notification switches, payment reminders and "attach invoice" are saved for launch.
  - 3D model upload has no file storage yet (`UploadDialog` lists the rules only); the plan size is a constant (`PLAN = 40`).
  - AI assistants show sample figures until the AI phase.
  - No Import, New price list, Add zone (the three zones are fixed), carrier labels or "Edit roles" (roles are in `config/admin.ts`). These need the database or a carrier account.
  - Logo, currency, time zone, units and order prefix are fixed in the build and shown read-only in Settings.
  - The cookie banner switch is saved, but the store sets only essential cookies today, so no banner shows.
  - Guide and blog bodies in the sample data are empty; the post page shows a "coming soon" note until staff write them.
  - Demo sign-ins (development only) use `DEMO_PASSWORD` in `lib/server/seed.ts`: admin `hannah.clarke@an-trimmings.example`, trade `buying@northgate.example`, retail `priya.shah@mail.example`.

### 2026-12-06: Session 5, categories, add product, product choices and the reviews carousel
- **Admin, Categories** (`/admin/categories`, nav item under Products): add a category with a banner picture, which shows in the category's "Explore our products" hero. Rename, re-describe, hide or show any category, and change its banner. Each category page lists its sub-categories: add or edit one with a card picture and an optional banner of its own.
  - Built-in categories and sub-categories can be hidden but not deleted.
  - A category with sub-categories, or a sub-category with products, can't be deleted.
- **Admin, Add product** (`/admin/products/new`, also `?category=` and `?collection=`):
  - details, category and sub-category, up to 8 photos;
  - zip tape colours, or the choices customers make on the product page, each with an optional extra price;
  - quantity tiers, specifications, visibility, stock and minimum order, search tags;
  - a live preview of the buy box.
  - Products added here get a photo editor and Delete on their edit page. Sample products can't be deleted.
- **Uploads:** JPG, PNG, WebP or AVIF, 6 MB each, checked by their first bytes (no SVG). They are saved in `.data/uploads` and served at `/uploads/<name>`. PLACEHOLDER: move them to object storage before production. "Choose from the site" also offers the pictures already in `public/images`.
- **Product choices** for the ranges that had none (`config/product-options.ts`):
  - COATS thread: shade, thread size, cone length;
  - VELCRO® Brand: side, colour, width, supplied as;
  - ribbons: colour, width, reel;
  - colour cards: which card.
  - Extras are added per unit to every tier before trade discounts, in the buy box and again on the server. New sample products show them: `coats-epic-poly-poly-thread`, `velcro-brand-sew-on-tape`, `double-faced-satin-ribbon`. Options, shades and extras are PLACEHOLDERS to confirm with the client.
- **Homepage reviews:** `ReviewCarousel` follows the Figma design:
  - the previous customer small on the left, the featured portrait, then stars, the quote, a yellow rule and the name, with the next three underneath;
  - it moves on every 5 seconds;
  - hover, focus or the pause button stops it, and so does a hidden tab;
  - reduced motion starts it paused.
- **Verified in the browser:**
  - added a category with an uploaded banner, a sub-category and a product with sizes and an extra;
  - showed the category, then saw the banner, the menu entry, the sub-category list and the product page;
  - the 32 mm size added £0.15 to every tier;
  - the server's basket line priced the thread choices correctly;
  - the carousel moved every 5.0 s;
  - nothing scrolls sideways at 375 px.
  - tsc and lint are clean and the build passes.
- **Fixed during checks:**
  - hidden "Remove" labels in table scrollers widened the product edit page on phones (pre-existing; see Conventions);
  - the choice table in Add product was 720 px wide on phones;
  - the toast said "on the shop now" for a product in a hidden category;
  - the edit page counted colours only as variants.
- **Demo data left in the store:**
  - "Elastic and Webbing" (live), with "Elastic Tapes" and "Knitted elastic tape", and their two uploads, made while testing;
  - a product "New" in Metal Zippers, added through the admin by someone else.
  - Delete them in the admin when they're no longer needed: the product first, then the sub-category, then the category.

### 2026-12-06: Session 6, homepage polish, hover industry cards and the missing pages

- **Header:** the search box is square like the other inputs (grey hairline, darker on hover, navy on focus). The divider between search and B2B is gone.
- **Hero matches the Figma and fits one screen (`home/HomeHero.module.css`):**
  - at 1280px and up every size (headline, photo, both white steps, rounded corners, trust badge, "New" cards, intro, buttons) is a Figma pixel times `--hu`;
  - `--hu` is `clamp(0.6px, (100svh - 124px) / 1000, 1px)`. The photo's height is whatever is left under the header (minus the paddings and the two-row headline, see the second pass below), so the hero ends at the fold;
  - dividing by 1000 rather than the design's 864 gives the photo a bigger share of the screen than in the Figma. The client asked for a bigger photo; it is about 15% taller than an exact scale-down;
  - small text keeps a minimum size;
  - the bottom-left white step now holds the intro and buttons, so it grows to fit them;
  - checked at 1280×720, 1366×657, 1536×730, 1440×900 and 1920×950;
  - below 1280px the stacked layout is unchanged.
- **Hairlines removed:** under the Industries and Expertise headings, at the end of the industry grid, above Standards, above Made to order and above Follow A&N Trimmings.
- **`home/ServiceTiles`:** three services, each with a square navy icon tile, a name and a line, with no rules. It replaces the lined list with round icons in Expertise and on `/logo-development`. The link under it is now a Button.
- **Industry cards (`home/IndustryCards` + `.module.css`):**
  - hover (90ms delay; closes 140ms after the pointer leaves), tap or keyboard focus opens a floating card over the row: a tinted header, then the product links;
  - the card opens upwards when the screen has no room below, so it never runs off the screen;
  - the motion is CSS only (opacity, shadow and the panel's grid row height) and reverses cleanly halfway. It replaced the GSAP Flip morph, which re-laid-out the card and looked jumpy;
  - Escape closes the card and returns focus.
- **Our Story:** removed `anticipatePin`. With Lenis it made the section pin about 40px early, a visible jump. The pin now starts and ends without a jump.
- **Footer:** at exactly 1024px the link columns made the page 16px wider than the window. They are narrower between 1024 and 1279px.
- **New pages:**
  - `/industries` and `/industries/[slug]` (what the sector needs, suggested ranges, other sectors). The content is in `lib/content/industries.ts`; `banner` is a PLACEHOLDER photo per sector;
  - `/delivery-and-returns`: zones, prices and the dispatch cut-off come from the admin settings; the returns wording is a PLACEHOLDER;
  - `/exhibitions`: shows come from `config/exhibitions.ts`, which is empty (PLACEHOLDER) until the client sends dates, so the page shows a "being confirmed" panel and a meeting form;
  - `/privacy` and `/terms`, using `content/PlainPage`. Both are factual PLACEHOLDERS (VAT, minimum orders and payment methods come from settings) and must be replaced by the client's legal text before launch.
- **Technical catalogue:** the homepage link asks for the catalogue through the contact form (`topic=samples`), because there is no PDF yet. When there is, set `download: true` and the file path in `config/home.ts`.
- **Verified:**
  - a curl check of 62 internal links returns 200 for every one;
  - nothing scrolls sideways at 375px on the homepage or the new pages;
  - tsc and lint are clean and the build passes.
- **Hero, second pass (client asked: full screen, title on two lines at most, a bigger title, a Light title with "That Make" bold and Regular text, photo fixed while scrolling):**
  - the headline is two rows: admin lines 1 and 2 share the top row, line 3 sits in the white step. Each word has its own mask and rises in turn on load; the h1 also holds the whole sentence for screen readers. A longer admin headline shrinks to stay on its row (`--chars` on the h1);
  - the headline is 96 `--hu` (the design has 68), with the Figma's -0.035em tracking; below 1280px it is `clamp(30px, 9vw, 76px)`. `--title` and `--head` in `HomeHero.module.css` set its size and where the photo starts under it (1.85 × the size), so the second row always lands in the white step;
  - font weights (client's choice, after trying all-bold, Figma and all-Regular versions): headline Light (300) with admin line 2 ("That Make") Bold (700); intro, hero buttons, news card text and the cards' "MORE" button Regular (400); trust line Medium (500); the "NEW" tag stays Bold. The hero buttons get 400 from `HomeHero.module.css`, because the Button component's base is SemiBold;
  - **Brand ring (client's request, from a reference of text set around a circle):** on desktop, between the headline's top row and the trust badge, "YKK • COATS • VELCRO® BRAND • SINCE 1968 •" runs around a thin circle with "A&N" upright in the middle, turning once every 28 seconds (CSS; it holds still with reduced motion). The headline, ring and badge share a flex row at 1280px and up (`display: contents` below), so the ring stays centred in the gap whatever the headline's width; its size is capped by the white band above the photo, so it never touches the photo. Decorative (`aria-hidden`); hidden below 1280px;
  - **Montserrat is self-hosted** (`src/app/fonts/montserrat-latin-variable.woff2`, Google Fonts' latin subset, variable 100 to 900, SIL Open Font License) and loaded with `next/font/local` in `app/layout.tsx`. The dev server could not reach fonts.googleapis.com, so it showed the Arial fallback, which has no light weight, and the client was judging weights in Arial. Characters outside the latin subset (e.g. Polish or Czech letters) fall back to Arial;
  - the trust badge is now one row (avatars, then stars over a one-line "Trusted by 500+ manufacturers") so the photo's raised corner no longer covers it. Below 1280px the title is balanced over two lines; the badge shows from 1024px and the title keeps room for it;
  - from 768px the photo is fixed to the window (`.media`: `position: fixed; inset: 0`), clipped to its rounded frame with `clip-path` (overflow does not clip fixed elements). The frame scrolls up over it, so scrolling down shows the photo's upper part (the zip puller). Nothing above the photo may get a transform, or it stops being fixed; the load-in zoom clears its transform when done. Phones keep the photo inside its frame;
  - a sticky hero with the page sliding over it as a sheet was tried first and removed at the client's request;
  - the white step corners overlap their steps by 1px, so no seam of photo shows at fractional sizes;
  - checked with the production build (Montserrat) at 1280×720, 1366×657, 1536×730, 1440×900, 1920×950, 1180×820, 1024×768, 768×1024, 640×900, 414×896, 375×812 and 360×740: the hero ends at the fold on desktop, the title is two rows and stays clear of the trust badge and the page edge, nothing scrolls sideways, and the photo stays at the top of the window while scrolling.
- **Brand scrollbars (client's request: in the brand, not rounded):** every scrollbar (the page, menus, tables, the basket, dialogs) is a 12px square navy bar (`--color-navy`, `--color-navy-hover` on hover, `--color-blue` while dragging) on a `--color-surface` track, with no arrow buttons. The rules are the `::-webkit-scrollbar` block in `globals.css` (Chrome, Edge, Safari). Firefox only takes the two colours, from an `@supports not selector(::-webkit-scrollbar)` block: never set `scrollbar-color` anywhere else, because Chrome ignores every `::-webkit-scrollbar` rule on an element (and, since it is inherited, its children) that has one. A scroller that should hide its bar uses `[scrollbar-width:none] [&::-webkit-scrollbar]:hidden` (the second part for Safari); the news carousel, the admin tab nav, the made-to-order nav and the portal nav do. Phones and tablets keep their own overlay scrollbars. Checked in Chrome at 1440×900: page and inner bars square and navy, the hidden ones still hidden.

### 2026-12-06: Session 7, Vercel deploy fix

- **Problem:** on `aandn.vercel.app` the category, product list and search pages showed "Something went wrong", and `/api/categories/*` and `/api/session` returned 500.
- **Cause 1, store:** it created `.data/store.json` in the app folder, and that folder is read-only on Vercel.
  - New `lib/server/data-dir.ts`: on Vercel or AWS Lambda the store and uploads go to the temp folder.
  - `store.ts` now keeps the data in memory if a folder can't be written, so the shop never crashes over it.
- **Cause 2, secret:** `SESSION_SECRET` isn't set in Vercel. It was confirmed live: a signed-looking cookie gives a 500.
  - The user has to add it, plus `NEXT_PUBLIC_SITE_URL=https://aandn.vercel.app`, in Vercel's Environment Variables, then redeploy.
  - The code still refuses to run without it, on purpose.
- **Verified:** tsc, lint and build are clean. The production build was run with `VERCEL=1`:
  - the collection, category, search and product pages return 200, and so do `/api/categories/ykk-zips` and `/api/session`;
  - `store.json` was written to the temp folder;
  - metal zippers shows its 24 products with no console errors.
- **Live:** the user added `SESSION_SECRET` in Vercel and pushed the fix (commit `47f8b5f`). On `aandn.vercel.app`, `/api/session`, `/api/categories/ykk-zips`, the category, collection and search pages all return 200, and metal zippers shows its 24 products with no console errors.

### 2026-12-06: Session 7b, Redis for the live site and the live admin sign-in

- **Problem:** on Vercel, checkout sometimes showed an empty basket, and the admin had no way to sign in.
  - Sessions lived in each server's memory and the store in each server's `/tmp`, so they were lost when a request landed on another server.
  - Production seeds no staff and turns demo sign-ins off.
- **Fix:**
  - The user connected Upstash Redis in Vercel (Production and Preview). It provides `KV_REST_API_URL` and `KV_REST_API_TOKEN`; the user pasted the values in chat, so they were told to rotate the token.
  - With those set, the store and sessions live in Redis (see Conventions). The store reads became async across about 70 files.
  - `ADMIN_EMAIL` and `ADMIN_PASSWORD` (`lib/server/owner.ts`) give the owner a live admin sign-in; the first sign-in creates their super admin account.
- **Verified:**
  - tsc, lint and the build are clean.
  - A local stand-in for Upstash ran with two production servers sharing it. All 13 cross-server checks passed: basket added on A seen on B, checkout totals and order on B, confirmation on A, wrong admin password refused, owner signs in on A and sees the order in B's admin.
  - In the browser, an item added on A showed at checkout on B.
  - Local dev without Redis still works: pages, basket, totals, demo admin sign-in.
- **Live:** the user pushed it (commit `8dd5c7e`) and the basket now survives to checkout on `aandn.vercel.app`. A production admin password was generated into the git-ignored `.data/admin-login.txt` for the user to put in Vercel.

### 2026-12-07: Session 8, cover hero with the shutters slider

- **Client's request:** the homepage hero becomes the full-bleed cover design (Figma `4013:32`) with the glass "New" cards on the right. It must not overflow the screen, the photos change with a "shutters" Swiper animation, and the content uses React Bits' FadeContent.
- **Built:**
  - `HomeHero.tsx`, a server component: photos, a dark gradient, the headline (admin lines 1 and 3 Light, line 2 Bold), intro, a white primary button and an outline secondary one. Along the bottom: trust badge, slide dots and round arrows. Glass cards sit on the right from 1024px and move under the photo below that.
  - `HeroSlider.tsx`, Swiper 12 (new dependency, `swiper`) with a custom effect in `shuttersEffect.ts`:
    - each photo is cut into 6 vertical strips that slide in one after another, alternately from above and below;
    - the photo inside each strip moves slower (parallax), and the covered photo darkens;
    - going back, the strips slide out again;
    - it loops, follows a swipe on touch screens, changes every 6.5 s while the hero is on screen and the tab is visible, and with reduced motion changes only when asked, instantly.
  - `reactbits/FadeContent.tsx`, the React Bits component ported to TypeScript and the project's GSAP. It blurs and fades the headline, intro, buttons, badge and cards in, and fades the cards under the hero in as they scroll into view.
  - Removed `HomeHeroMotion.tsx` (the old stepped hero's entrance) and its `data-hero-frame` CSS. `NewsCarousel` cards lost their `data-enter`.
- **Fit:**
  - From 1024px the hero is exactly the screen under the header. Every size is Figma pixels times `--hu`, which follows both the height (776) and the width (1280), between 0.6 and 1px.
  - Below 1024px the hero stacks and fills the screen. Short phones (under 800px tall) get tighter spacing; under 700px the trust badge hides.
- **Decisions:**
  - Buttons stay Regular weight, the client's earlier choice for the hero buttons (the Figma has SemiBold).
  - Stars use the site's blue `--color-star`.
  - The cards' position isn't in the Figma frame: they are centred beside the text block, 404 design px from the right edge, and run off the screen.
- **PLACEHOLDER:** the site has only two hero-sized photos, so slide 3 is the denim photo again, cropped to the stitching. The client should send three wide photos (2560×1440 or larger).
- **Verified (dev server, port 3001, because port 3000 had another copy's `next start`):**
  - at 1440×900 every piece lands on its Figma position (headline 108, intro 380, buttons 520, badge 690, arrows 686);
  - the hero ends at the bottom of the screen with no overlap and no sideways scroll at 1920×950, 1536×730, 1366×657, 1280×720, 1024×768, 768×1024, 414×896, 375×812, 375×667 and 360×740;
  - autoplay, next, previous, the dots and a full loop in both directions all settle with the right strips in and out;
  - tsc and lint are clean.

## Next Steps

- [ ] Get three wide hero photos from the client and put them in `hero.slides` (`config/home.ts`).
- [ ] Vercel: rotate the Upstash token, add `ADMIN_EMAIL`, `ADMIN_PASSWORD` (from `.data/admin-login.txt`) and `NEXT_PUBLIC_SITE_URL=https://aandn.vercel.app`, then check `/admin` sign-in on the live site.
- [ ] Admin picture uploads on Vercel still go to one server's `/tmp`: move them to object storage (see the file storage item below).
- [ ] Build the rest of the homepage sections in order.
- [ ] Get real product data, images and reviews from the client (or the catalogue export) to replace `lib/catalog/data.ts`.
- [ ] Connect a payment provider (cards, wallets, PayPal) and email sending (invites, order emails, reminders).
- [ ] Move `.data/store.json` to a database, then add imports, extra shipping zones and editable roles.
- [ ] Add file storage (object storage) for picture uploads (now in `.data/uploads`) and 3D model uploads.
- [ ] Confirm the product choices, shades and extra prices in `config/product-options.ts` with the client.
- [ ] Move rate limits to Redis before launch (sessions and the store moved in Session 7b).
- [ ] Replace the placeholder privacy, terms and returns wording with the client's own text.
- [ ] Add the client's exhibition dates to `config/exhibitions.ts`, a photo per sector, and the technical catalogue PDF.
