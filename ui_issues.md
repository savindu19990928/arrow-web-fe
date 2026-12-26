# UI & Responsiveness Audit Report — Arrow Ventures Web Frontend

Comprehensive audit of responsiveness, visual/styling, accessibility (WCAG 2.1 AA), and UX issues across the entire React + Vite + Tailwind CSS 3.4 storefront and admin panel (`index.html`, `src/index.css`, `tailwind.config.js`, and all files under `src/pages/` and `src/components/`).

## Audit Scope & Methodology

- **Viewports analyzed:** `320px` (small phone), `375px–414px` (standard phone), `640px` (`sm`), `768px` (`md`), `1024px` (`lg`), `1280px+` (`xl` / `max-w-site`), and landscape phones (height `<= 420px`) / short laptops (height `<= 900px`).
- **Verification method:** Static line-by-line code review of all source files, compiled CSS cascade verification against `dist/assets/index-Ww4lpndC.css`, and mathematical WCAG 2.1 contrast ratio checks.
- **Browser note:** Live browser rendering via Chrome DevTools was skipped because Chrome remote debugging was not active (`DevToolsActivePort` not found). No application source files were modified during this audit.
- **Important layout constants:**
  - `Header.tsx` is a single sticky bar at `h-14` (`56px`) with no announcement bar.
  - `Admin.tsx` (`max-w-site` `1280px`) uses a `230px` sidebar + `gap-8` (`32px`) + `px-6` (`48px`), which makes the **`1024px` (`lg`) content area only `714px` wide — narrower than a `768px` tablet (`720px`)**.
  - `.btn-primary`, `.btn-outline`, and `.btn-accent` in [src/index.css](src/index.css) all set `white-space: nowrap;`.

---

## Executive Summary

| Severity | Count | Key Focus Areas |
| --- | ---: | :--- |
| **Critical** | **4** | Unconfirmed financial refunds/approvals, stale product/verification form overwrite risks, infinite order detail spinner |
| **High** | **33** | CSS cascade override bug, missing font, broken favicon, contrast failures, `1024px` admin cramping, hero landscape overflow, ARIA/focus traps, missing form labels, missing pagination, placeholder links |
| **Medium** | **43** | iOS input zoom, reduced-motion gap, touch targets `< 44×44px`, header crowding, scrims, scroll traps, double-submit guards, error/empty states |
| **Low** | **55** | Minor spacing/truncation, grammar (`"1 reviews"`), heading skips, external-link hints, dead code, raw IDs, table semantics |

### Highest-Leverage Fixes First (Fix ~40% of visible bugs at once)
1. **Move `.btn-*`, `.input`, `.label`, `.headline`, `.eyebrow`, `.slant-*` into `@layer components`** in [src/index.css](src/index.css) (resolves `H1`: fixes broken `pl-9` coupon icon overlap, unhidden mobile Maintenance CTA, ignored `Pager` padding, and overridden input text sizes).
2. **Align `tailwind.config.js` `fontFamily` to `'Outfit'`** (resolves `H2` across 40+ `font-display` headings).
3. **Darken text-only semantic colors** (`text-sale`, `text-eco`, `text-brand` on `bg-brand-soft`) for `>= 4.5:1` WCAG AA contrast (resolves `H33`).
4. **Fix `1024px` (`lg`) admin breakpoints** (`lg:` → `xl:` in multi-column grids and KPI strips, add `max-h`/`overflow-y-auto` to `Admin.tsx` sidebar) (resolves `H22`–`H27` and multiple Medium admin findings).
5. **Add an accessible confirmation modal** for financial refunds, cancellation/slip approvals, and destructive actions (resolves `C1` and replaces `window.confirm`).
6. **Bump mobile `.input` font-size to `1rem`** (stops iOS Safari auto-zoom) and wrap `<App>` in `<MotionConfig reducedMotion="user">`.

---

## Status of Previous `RESPONSIVENESS_ISSUES.md` Items

| ID | File(s) | Status | Current Code Verification |
| --- | --- | --- | --- |
| **H1** | [OrderTimeline.tsx](src/components/orders/OrderTimeline.tsx) | **Fixed** | Vertical `< sm`, 6-col `sm+`, `HANDED_OVER` mapped to `IN_TRANSIT`. Minor UX/a11y residuals (`M16`). |
| **H2** | [Shop.tsx](src/pages/Shop.tsx) | **Fixed** | Price inputs have `min-w-0 flex-1`; `–` has `shrink-0`. Missing `min > max` validation (`M17`). |
| **H3** | [Shop.tsx](src/pages/Shop.tsx) | **Fixed** | Pagination uses `flex-wrap` and `shrink-0`. Missing windowing/Prev-Next/`44px` targets (`M18`). |
| **H4** | [HomeHero.tsx](src/components/home/HomeHero.tsx) | **Partially Fixed** | Pill switcher now fits `320px` (`no-scrollbar max-w-full overflow-x-auto`, `w-14 shrink-0`). **`sm:min-h-[560px]` still overflows landscape phones** (`H4`). |
| **H5** | [PromoBanners.tsx](src/components/home/PromoBanners.tsx) | **Fixed** | `min-h-[260px]` prevents `320px` clipping. Minor `768px` tightness caveat (`md:aspect-[5/4]`). |
| **H6** | [HeaderSearch.tsx](src/components/layout/HeaderSearch.tsx) | **Fixed** | Close button visible on mobile; panel has `max-h-[calc(100svh-3.5rem)] overflow-y-auto`. A11y/focus residuals (`H10`, `M4`). |
| **H7** | [Maintenance.tsx](src/pages/Maintenance.tsx) | **Fixed** | Sticky sub-nav uses `top-14` (`56px`), matching `Header`. New CSS cascade bug found on CTA button (`H1`). |
| **M1** | [AdminCancellations.tsx](src/components/admin/AdminCancellations.tsx) | **Fixed** | `grid-cols-1 sm:grid-cols-3` summary & `grid-cols-1 lg:grid-cols-2` with `min-w-0`. Minor KPI/order# residuals (`M35`). |
| **M2** | [Checkout.tsx](src/pages/Checkout.tsx) | **Fixed** | `grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]`, `min-w-0`, `!whitespace-normal` submit. New `pl-9` CSS override bug (`H1`). |
| **M3** | [Cart.tsx](src/pages/Cart.tsx), [WishlistPanel.tsx](src/components/account/WishlistPanel.tsx) | **Fixed** | `grid-cols-1`/`min-w-0`/`flex-wrap`, Wishlist uses `md:grid-cols-2`. Minor `320px` tightness (`M26`). |
| **M4** | [Account.tsx](src/pages/Account.tsx), [OrdersPanel.tsx](src/components/account/OrdersPanel.tsx), [AddressesPanel.tsx](src/components/account/AddressesPanel.tsx), [OrderRequestForm.tsx](src/components/account/OrderRequestForm.tsx) | **Fixed** | Headings scaled, `no-scrollbar`, `flex-wrap` button rows, flexible order row. Residual `sm:flex-nowrap` at `640px` (`M23`). |
| **M5** | [AdminInventory.tsx](src/components/admin/AdminInventory.tsx) | **Fixed** | Table wrapped in `overflow-x-auto`, `grid-cols-1`, `min-w-0`, `flex-wrap`. |
| **M6** | [AdminOverview.tsx](src/components/admin/AdminOverview.tsx), [AdminVerifications.tsx](src/components/admin/AdminVerifications.tsx), [AdminReports.tsx](src/components/admin/AdminReports.tsx) | **Mostly Fixed** | Mobile issues fixed; **new `1024px` (`lg`) cramping remains** (`H25`, `H26`, `M33`). |
| **M7** | [OrderComplete.tsx](src/pages/OrderComplete.tsx), [OrderDetail.tsx](src/components/account/OrderDetail.tsx), [PaymentPanel.tsx](src/components/checkout/PaymentPanel.tsx) | **Fixed** | Grids/wrapping/scales fixed. Nested `TrackOrder` + `PaymentPanel` cramping remains (`H14`). |
| **L1** | [PageHero.tsx](src/components/layout/PageHero.tsx) | **Fixed** | Breadcrumbs now have `flex-wrap`. |
| **L2** | [Policy.tsx](src/pages/Policy.tsx) | **Fixed** | `grid-cols-1`, `min-w-0`, `break-words`. Sticky TOC clipping remains (`M15`). |
| **L3** | [Auth.tsx](src/pages/Auth.tsx), [NotFound.tsx](src/pages/NotFound.tsx) | **Fixed** | `Auth` uses `100svh - 3.5rem` & `text-3xl sm:text-5xl`; `NotFound` uses `flex-wrap justify-center`. |
| **L4** | [ProductDetail.tsx](src/pages/ProductDetail.tsx), [Cart.tsx](src/pages/Cart.tsx) | **Partially Fixed** | Stepper is `h-11 w-11` (`44px`) on `< sm`, drops to `sm:h-10 sm:w-10` (`40px`) on touch tablets; Cart trash is `40px` everywhere (`M5`, Low). |

---

## Critical Issues (Real-Money & Data-Integrity Risks)

### C1 — Financial refunds, bank slip approvals, and cancellation approvals execute with NO confirmation dialog
- **Category:** UX | **Files:** [AdminPayments.tsx](src/components/admin/AdminPayments.tsx#L49-L74) (L161–163), [AdminCancellations.tsx](src/components/admin/AdminCancellations.tsx#L39-L75) (L153–156, L211–224), [AdminVerifications.tsx](src/components/admin/AdminVerifications.tsx#L51-L79) (L178–183)
- **Issue:** Irreversible PayHere online refunds, manual bank refunds, atomic stock-restoring cancellation approvals, and bank slip approve/reject actions fire on a single tap with no summary confirmation of order number, action, and LKR amount.
- **Fix:** Gate all irreversible actions behind an accessible in-app confirmation modal (`role="alertdialog"`, `aria-modal="true"`, Escape handling, focus trap) displaying exact order number, action, and LKR amount.

### C2 — Stale product data overwrite risk in `AdminProducts` Edit flow
- **Category:** UX | **File:** [AdminProducts.tsx](src/components/admin/AdminProducts.tsx#L142-L168)
- **Code:** `setEditingId(p.id)` runs before `await api('/api/admin/catalog/products/' + p.id + '/')` resolves.
- **Issue:** Switching from Product A to Product B immediately shows Product A's values under heading `Edit product #B` with no loading spinner. If the fetch fails, `editingId` stays `B` while `productForm` holds `A`'s data — saving **silently overwrites Product B with Product A's fields**.
- **Fix:** Clear form fields and track `editLoading`/`editError` when switching IDs; disable Save until the loaded detail matches `editingId`.

### C3 — Switching verification queue items preserves previous order's form input
- **Category:** UX | **File:** [AdminVerifications.tsx](src/components/admin/AdminVerifications.tsx#L95)
- **Code:** `onClick={() => setSelected(p)}`
- **Issue:** Typing `transaction_id`, `admin_notes`, or checking `confirm_without_slip` for Order A and clicking Order B keeps Order A's values in the inputs, risking cross-order approval with the wrong bank transaction ID.
- **Fix:** Reset `form` inside the queue selection handler (or via `useEffect` keyed on `current?.id`).

### C4 — Expanded order detail stuck on infinite `<Spinner />` when fetch fails
- **Category:** UX | **File:** [AdminOrders.tsx](src/components/admin/AdminOrders.tsx#L61-L94) (L242–243)
- **Code:** `{detailLoading || !detail || detail.id !== o.id ? <Spinner className="py-6" /> : ...}`
- **Issue:** If `GET /api/admin/orders/${o.id}/` fails, `detailLoading` turns `false` while `detail` remains `null` (or the previous order), showing an infinite spinner with no error message or Retry button.
- **Fix:** Track `detailError` and render `<ErrorState message={detailError} onRetry={() => fetchDetail(o.id)} />`.

---

## High-Severity Issues

### Styles, Layout, Header, Home & Shared UI

#### H1 — Unlayered `.btn-*` and `.input` CSS rules silently override Tailwind utilities
- **Category:** Visual / Responsiveness | **File:** [src/index.css](src/index.css#L7) (L46–137)
- **Verified in `dist/assets/index-Ww4lpndC.css`:** `.hidden` (byte `7439`), `.px-3` (`22644`), `.py-2` (`23260`), `.pl-9` (`24167`), and `.text-[13px]` (`24831`) all appear **before** `.btn-accent` (`34870`), `.input` (`35254`), `.btn-primary` (`35647`), and `.btn-outline` (`36089`) with equal specificity `(0,1,0)`.
- **Concrete breakage:**
  - [Checkout.tsx:322](src/pages/Checkout.tsx#L322) — `input pl-9 uppercase` collapses to `0.9rem` left padding, **overlapping coupon text with `TagIcon`**.
  - [Maintenance.tsx:46](src/pages/Maintenance.tsx#L46) — `btn-accent ml-auto hidden px-4 py-2 text-[13px] md:inline-flex` ignores `hidden` and compact sizing, so the CTA stays **visible on mobile `< md`** and bloats the sticky sub-nav.
  - [Pager.tsx:20,23](src/components/ui/Pager.tsx#L20-L23) — `btn-outline px-3 py-2` stays wide with `0.7rem 1.4rem` padding.
  - Admin inputs ignore `text-sm`/`text-xs` utility overrides.
- **Fix:** Wrap `.headline`, `.eyebrow`, `.input`, `.label`, `.btn-accent`, `.btn-primary`, `.btn-outline`, and `.slant-*` in `@layer components { ... }`, and `.no-scrollbar` in `@layer utilities { ... }`.

#### H2 — Font mismatch: `Plus Jakarta Sans` is configured in Tailwind but never loaded
- **Category:** Visual | **Files:** [tailwind.config.js:31-32](tailwind.config.js#L31-L32), [src/index.css:2,20,34](src/index.css#L2)
- **Issue:** `src/index.css` only imports **`Outfit`**, while `tailwind.config.js` binds `font-display` and `font-sans` to `"Plus Jakarta Sans"`. Every component using `font-display` (40+ headings across Storefront, Product, Account, and Admin) falls back to OS `system-ui` while `body`/`.headline` render in `Outfit`.
- **Fix:** Update `tailwind.config.js` `fontFamily.display` and `sans` to `['Outfit', 'system-ui', 'sans-serif']` (or load `Plus Jakarta Sans`).

#### H3 — Broken favicon declaration & runtime `document.title` wipe
- **Category:** Visual / UX | **Files:** [index.html:5](index.html#L5), [src/index.tsx:7-25](src/index.tsx#L7-L25)
- **Issue:** `<link rel="icon" type="image/svg+xml" href="/favicon.ico" />` uses the wrong MIME type and references a file absent from `public/` (404 before JS runs). At runtime `src/index.tsx` swaps it to `/Arrow_Ventures_Logo.png` (transparent `150×150` near-black `#050505` mark — nearly invisible on dark tab bars and iOS `apple-touch-icon`). Line 22 also briefly wipes the SEO `<title>` to `"Arrow Ventures"`.
- **Fix:** Place real `favicon.svg` (dark-mode aware or white pill), `favicon.ico`, and opaque `180×180` `apple-touch-icon.png` in `public/`, fix `<link rel="icon">`, and remove `setFavicon()` and `document.title = "Arrow Ventures"` overrides.

#### H4 — `HomeHero` landscape-phone overflow & bright-sky / fallback text contrast failure
- **Category:** Responsiveness / Visual / Accessibility | **File:** [HomeHero.tsx:84,163](src/components/home/HomeHero.tsx#L84)
- **Issue:**
  1. `sm:min-h-[560px]` triggers on landscape phones (`>= 640px` wide, `<= 420px` tall), making hero + `56px` header = `616px` (`196–256px` vertical overflow). `h-[calc(100svh-6.25rem)]` subtracts `100px` instead of the real `56px` (`3.5rem`) header.
  2. Hero images (`01`–`03`) have bright sky/water highlights behind white text on the left half. Over white blended with `bg-black/25`, white text contrast drops to **`1.84:1`** (fallback `bg-[#d9d9d9]` + `bg-black/25` = **`2.52:1`**). Both fail WCAG AA.
- **Fix:** Use `min-h-[360px] sm:[@media(min-height:600px)]:min-h-[560px]`, change fallback `bg-[#d9d9d9]` → `bg-ink`, and replace flat `bg-black/25` with `bg-gradient-to-r from-black/65 via-black/35 to-black/10`.

#### H5 — Auto-advancing carousels & hero video ignore `prefers-reduced-motion` and lack Pause controls
- **Category:** Accessibility | **Files:** [HomeHero.tsx:22-26,46-49,125](src/components/home/HomeHero.tsx#L22-L26), [FeatureTabs.tsx:12](src/components/home/FeatureTabs.tsx#L12), [useCarousel.ts:18-48](src/hooks/useCarousel.ts#L18-L48)
- **Issue:** Both carousels advance every 6s and Hero Slide 1 auto-plays video with no Pause/Play button (violates WCAG 2.2.2; hover-pause doesn't work for keyboard/touch users). Neither `useCarousel` nor hero `<video>` honors `useReducedMotion()`.
- **Fix:** Pause auto-advance and video when `reduceMotion` is `true`, and add visible Pause/Play toggle buttons on both carousels.

#### H6 — Inactive `FeatureTabs` labels fail WCAG contrast (`2.35:1`)
- **Category:** Visual / Accessibility | **File:** [FeatureTabs.tsx:56](src/components/home/FeatureTabs.tsx#L56)
- **Issue:** `text-ink/35` on `#FFFFFF` = **`2.35:1`**, failing both normal (`4.5:1`) and large-text (`3.0:1`) WCAG AA.
- **Fix:** Change to `text-ink-600` (`7.73:1`) or `text-muted` (`5.28:1`).

#### H7 — `Header` mobile drawer lacks dialog semantics, focus trap, `Escape`, and focus restoration
- **Category:** Accessibility / UX | **File:** [Header.tsx:141,150-215](src/components/layout/Header.tsx#L150-L215)
- **Issue:** Missing `role="dialog" aria-modal="true"`, `aria-controls` on hamburger button, `Escape` key handler, focus trap, initial focus move, and focus return. Backdrop `<button>` duplicates the `"Close menu"` tab stop.
- **Fix:** Implement full modal drawer semantics, trap focus, handle `Escape`, restore focus on close, and set `tabIndex={-1} aria-hidden="true"` on the backdrop.

#### H8 — Mobile drawer `z-50` is trapped inside `<header>`'s `z-40` stacking context
- **Category:** Visual / CSS Stacking | **File:** [Header.tsx:43,153](src/components/layout/Header.tsx#L43)
- **Issue:** `sticky top-0 z-40` creates a stacking context on `<header>`, capping the drawer's `z-50` globally at `40`. Sibling `z-50` overlays in `<main>` (e.g., [Shop.tsx:346](src/pages/Shop.tsx#L346)) stack **above** the mobile nav drawer.
- **Fix:** Render the mobile drawer via `createPortal(..., document.body)` (or lift it into `Layout.tsx`).

#### H9 — Desktop `E-Bikes` mega-menu & `Support` dropdown keyboard/touch failures
- **Category:** Accessibility / UX | **File:** [Header.tsx:51-94,99-111](src/components/layout/Header.tsx#L51-L94)
- **Issue:** Neither menu closes on `Escape`. `E-Bikes` lacks `aria-controls`, outside-click/blur close, and `max-h-[calc(100svh-3.5rem)] overflow-y-auto`. `Support` is hover/`focus-within` on a `<Link to="/contact">` with no chevron and no `aria-expanded` — on `1024px+` touch tablets, tapping navigates away immediately instead of opening the dropdown.
- **Fix:** Add `Escape`, blur/outside-click close, `aria-controls`, and max-height scroll to `E-Bikes`; convert `Support` to a button-controlled disclosure menu (or split link + chevron button) with `aria-expanded`.

#### H10 — `HeaderSearch` combobox ARIA errors & `Escape` only bound to `<input>`
- **Category:** Accessibility | **File:** [HeaderSearch.tsx:29-39,69-77,135-136](src/components/layout/HeaderSearch.tsx#L29-L39)
- **Issue:** `Escape` stops working when focus moves to Clear/Close/results; `aria-controls="header-search-results"` points to an unmounted node when loading/empty/error; `<Link>` is nested inside `role="option"` (invalid ARIA 1.2); `aria-live="polite"` wraps the entire panel including pills and prices (noisy SR announcements).
- **Fix:** Bind `Escape` on the panel/`document`, keep the listbox mounted or tie `aria-expanded` to `results.length > 0`, avoid nesting `<Link>` inside `role="option"`, and move `aria-live="polite"` to a dedicated summary line (`"{total} results"`).

#### H11 — Placeholder social URLs and conflicting contact details
- **Category:** UX | **Files:** [site.ts:1-8,28-32](src/data/site.ts#L28-L32), [policies.ts:20-23](src/data/policies.ts#L20-L23), [Footer.tsx:71](src/components/layout/Footer.tsx#L71), [CommunityGrid.tsx:9](src/components/home/CommunityGrid.tsx#L9)
- **Issue:** Links go to generic root domains (`facebook.com`, `youtube.com`, `instagram.com`). Phone/email use placeholders (`+94 77 123 4567`, `info@arrowventures.com`), while `policies.ts` lists `www.arrowventures.lk`.
- **Fix:** Replace with verified production social profile URLs, phone number, and matching domain email before launch (or hide unconfigured social icons).

---

### Storefront Pages & Checkout

#### H12 — `About.tsx` CTA banner photo overlaps white text with no scrim & Story slant mismatch
- **Category:** Visual / Responsiveness | **File:** [About.tsx:32-35,103-118](src/pages/About.tsx#L103-L118)
- **Issue:** In the bottom CTA, the `w-[48%]` grayscale photo overlaps the white text block across `768px`, `1024px` (`~164px` overlap), `1280px`, and `1440px` with **no dark scrim**, while `md:mr-40` reserves blank space at `768–1023px` where the divider/logo are hidden. In Our Story, the `skew-x-[-24deg]` divider angle is nearly 3× steeper than `.slant-right`'s `8.3°–15.7°` clip-path and lacks `overflow-hidden`. At `lg:`, `right-32` divider touches `LogoMark` (`right-8 w-24`).
- **Fix:** Convert the CTA section to a 2-column grid (`grid-cols-1 md:grid-cols-[44%_1fr]`), change `md:mr-40` → `lg:mr-40`, match the Story divider via `clip-path`/SVG on `md+` only (`md:slant-right`), and add `overflow-hidden`.

#### H13 — `Contact.tsx` form is a `mailto:` stub with a misleading success toast
- **Category:** UX | **File:** [Contact.tsx:29-34](src/pages/Contact.tsx#L29-L34)
- **Issue:** Submitting triggers `window.location.href = 'mailto:...'` and immediately displays a green success toast. Webmail users without a desktop mail handler see nothing happen and can lose their message.
- **Fix:** Wire to a backend enquiry endpoint, or relabel the button `"Compose email"`, provide copy-email/WhatsApp fallback, and use `toast.info`.

#### H14 — `PaymentPanel` slip form & PayHere button cramp/clip inside `TrackOrder`
- **Category:** Responsiveness | **File:** [PaymentPanel.tsx:205,220,265](src/components/checkout/PaymentPanel.tsx#L205-L220) (nested in [TrackOrder.tsx:76,110](src/pages/TrackOrder.tsx#L76))
- **Issue:** At `1024px` inside `TrackOrder`, inner panel width is `460px` — `sm:grid-cols-3` crushes native `<input type="date">` into `142px`, and `sm:grid-cols-2` squeezes bank cards to `192px`. At `320px`, inner width is `192px`, placing the `nowrap` `"Pay with PayHere"` button (`~190px`) right on the edge of horizontal overflow.
- **Fix:** Use `grid-cols-1 xl:grid-cols-2` for bank accounts and `grid-cols-1 md:grid-cols-2 xl:grid-cols-3` (with `min-w-0`) for the slip form (or container queries), tighten mobile padding (`p-4 sm:p-6`), and make the PayHere button `w-full !whitespace-normal text-center sm:w-fit`.

#### H15 — `Shop.tsx` mobile filter drawer lacks `aria-modal`, `Escape`, focus trap, and trigger state
- **Category:** Accessibility / UX | **File:** [Shop.tsx:35-45,245,348-367](src/pages/Shop.tsx#L348-L367)
- **Issue:** `role="dialog"` omits `aria-modal="true"`; `Escape` does not close it; focus escapes behind the backdrop and is not moved/restored; Filters button lacks `aria-expanded` and `aria-controls`.
- **Fix:** Add `aria-modal="true"`, `Escape` handler, focus trap/restoration, and `aria-expanded` + `aria-controls`.

---

### Product, 3D Viewer & Account

#### H16 — `ModelViewer` CDN script failure causes an infinite loading spinner
- **Category:** UX | **File:** [ModelViewer.tsx:10-25](src/components/product/ModelViewer.tsx#L10-L25)
- **Issue:** Dynamically injected `<script>` has no `error` listener or timeout. If `ajax.googleapis.com` is blocked or offline, `customElements.whenDefined('model-viewer')` hangs forever.
- **Fix:** Track `'loading' | 'ready' | 'error'` state with an `error` listener + timeout fallback, and show an error UI with Retry / switch-to-photos option.

#### H17 — `WishlistPanel` empty `src=""` broken image & `object-cover` cropping
- **Category:** Visual / UX | **File:** [WishlistPanel.tsx:26-28](src/components/account/WishlistPanel.tsx#L26-L28)
- **Issue:** Null `primary_image` renders `<img src="" />` (broken image icon + wasted page request), with no `onError` handler. `object-cover` crops wide e-bikes inside the `96×80px` box.
- **Fix:** Conditionally render `<img>` only when truthy, add `onError` fallback, and use `object-contain p-1`.

#### H18 — `ProductCard` `nowrap` buttons cramp at `1024px`, badge/heart collision, misleading `"Buy Now"`
- **Category:** Responsiveness / UX | **File:** [ProductCard.tsx:48-74,100-116](src/components/product/ProductCard.tsx#L100-L116)
- **Issue:** Inside `ProductDetail`'s `lg:grid-cols-4` at `1024px` (`190px` inner card width), two `nowrap` buttons get `91px` each with zero horizontal padding (`"Learn More"` nearly clips). `left-4 top-4` badges can collide with the `right-4 top-4` wishlist heart. `"Buy Now"` only adds to cart, unlike `ProductDetail.tsx`'s `"Buy Now"` which navigates to `/checkout`.
- **Fix:** Use `lg:grid-cols-3 xl:grid-cols-4` (or stack buttons below `xl`), constrain badges with `max-w-[calc(100%-4rem)]`, and rename `"Buy Now"` to `"Add to Cart"` (or navigate to `/checkout`).

#### H19 — 3D viewer `"Drag to rotate"` hint overlaps AR button on `sm+`/`lg` and crowds `320px`
- **Category:** Responsiveness / Visual | **Files:** [ProductGallery.tsx:326-333](src/components/product/ProductGallery.tsx#L326-L333), [ModelViewer.tsx:107-110](src/components/product/ModelViewer.tsx#L107-L110)
- **Issue:** At `lg:` (`~500px` gallery stage), centered `"Drag to rotate"` (`~195px` wide) and right-aligned `"View in your space"` (`~150px` wide) share `bottom-4` and overlap. On `320px` (`216px` stage height), top + bottom overlays leave only `~60px` clear center.
- **Fix:** Move hint away from `ar-button` (e.g., `left-4 bottom-4` or top-center), hide decorative `w-10` bars on narrow screens, and dismiss after first pointer interaction.

#### H20 — `ProductDetail` tabs fail WAI-ARIA Tabs pattern & hide off-screen tabs on mobile with no cue
- **Category:** Accessibility / Responsiveness | **File:** [ProductDetail.tsx:444-461](src/pages/ProductDetail.tsx#L444-L461)
- **Issue:** Missing `id`, `aria-controls`, `aria-labelledby`, roving `tabIndex`, and arrow/`Home`/`End` key handlers. On `320–414px`, `"Reviews"` and `"FAQs"` scroll off-screen inside `no-scrollbar` with no fade cue.
- **Fix:** Implement full WAI-ARIA Tabs attributes/keyboard nav and add a subtle right-edge fade when overflowing.

#### H21 — Color swatch text contrast fails WCAG AA & disabled white swatches vanish
- **Category:** Accessibility / Visual | **Files:** [ProductDetail.tsx:348-362](src/pages/ProductDetail.tsx#L348-L362), [format.ts:30-37](src/utils/format.ts#L30-L37)
- **Issue:** `getContrastInk` uses naive RGB luma instead of WCAG linearized relative luminance — saturated colors fail (`#00CC00` white = `2.24:1`, `#FF8800` white = `~2.4:1`, `#FF6633` white = `~2.9:1`, `#7878FF` white = `~3.4:1`). White swatch border `border-black/20` (`~1.6:1`) drops to `rgba(0,0,0,0.08)` when `disabled:opacity-40`.
- **Fix:** Use proper WCAG 2.1 sRGB relative luminance formula, strengthen swatch border to `border-black/35`, and mark disabled swatches with strike/text instead of fading the entire border to 40%.

---

### Admin Panel

#### H22 — `Admin.tsx` sticky desktop sidebar clips bottom nav items on `<= 900px`-tall laptops
- **Category:** Responsiveness | **File:** [Admin.tsx:161](src/pages/Admin.tsx#L161)
- **Issue:** 6 groups / 16 nav links (`~830px` tall) pinned at `lg:top-20` (`80px`) need `>= 910px` height. On `1280×720`, `1366×768`, and `1440×900` screens, `Reports`, `Notifications`, `Users & Roles`, and `Settings` clip below the fold with no scroll container.
- **Fix:** Add `lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto lg:pr-1`.

#### H23 — `AdminProducts` `lg:grid-cols-6` crushes filter selects to `109px` at `1024px`
- **Category:** Responsiveness | **File:** [AdminProducts.tsx:395](src/components/admin/AdminProducts.tsx#L395)
- **Issue:** Inside `714px` content width minus `60px` gaps, 6 equal columns are `109px` wide (`~80px` text), truncating `"All categories"`, `"All brands"`, `"All statuses"`, and `"3D: Any"`.
- **Fix:** Change to `grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6`.

#### H24 — `AdminBankSettings` 6-column fieldset crushes inputs to `81–122px` at `1024px`
- **Category:** Responsiveness | **File:** [AdminBankSettings.tsx:70-75](src/components/admin/AdminBankSettings.tsx#L70-L75)
- **Issue:** Inside `632px` fieldset width minus gaps and trash button (`532px`), Bank/Account inputs shrink to `122px`, Branch to `102px`, SWIFT to `81px` (only `121px` even at `1280px+`). Missing `grid-cols-1` and `min-w-0`.
- **Fix:** Change to `grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3` with `min-w-0` on field wrappers.

#### H25 — `AdminVerifications` fixed `320px` queue leaves only `298px` inner detail width at `1024px`
- **Category:** Responsiveness | **File:** [AdminVerifications.tsx:87,119,161](src/components/admin/AdminVerifications.tsx#L87)
- **Issue:** `714 - 320 - 32 = 362px` (`298px` inner after `md:p-8`), squeezing `<dl>` to `~89px`/col, inputs to `~141px`, and receipt previews to tiny illegible thumbnails.
- **Fix:** Use `lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]`, `lg:grid-cols-1 xl:grid-cols-3` on `<dl>`, and `lg:grid-cols-1 xl:grid-cols-2` on inputs.

#### H26 — `AdminReports` `lg:grid-cols-5` KPI strip & `lg:grid-cols-4` summary cramp currency at `1024px`
- **Category:** Responsiveness | **File:** [AdminReports.tsx:197,248](src/components/admin/AdminReports.tsx#L197)
- **Issue:** `lg:grid-cols-5` leaves **`101px` inner width** per KPI (`text-lg` LKR wraps 3 lines); `lg:grid-cols-4` leaves `148.5px` for `text-2xl sm:text-3xl` totals.
- **Fix:** Use `lg:grid-cols-3 xl:grid-cols-5` and `gap-x-6 lg:grid-cols-2 xl:grid-cols-4`.

#### H27 — `AdminOrders` traps entire order detail & 14-field delivery form inside `min-w-[780px]` scroll table
- **Category:** Responsiveness | **File:** [AdminOrders.tsx:199,240-380](src/components/admin/AdminOrders.tsx#L199)
- **Issue:** On phones, tablets, and `1024px` laptops (`714px` content width), expanding an order forces horizontal scrolling inside a `780px`-wide cell just to read totals or save delivery updates.
- **Fix:** Render order details in a drawer/panel outside the scrollable table (or stacked cards below `xl`).

#### H28 — Missing programmatic labels on 41+ admin form controls
- **Category:** Accessibility | **Files:** [AdminOrders.tsx:301-356,371-376](src/components/admin/AdminOrders.tsx#L301-L356) (14 delivery fields + cancel reason), [AdminProducts.tsx:404-409,548-552,612-646](src/components/admin/AdminProducts.tsx#L612-L646) (search + 3 spec + 15 variant/3D controls), [SeoAeoFields.tsx:44-237](src/components/admin/SeoAeoFields.tsx#L44) (8 unassociated labels + dynamic FAQ/highlight rows)
- **Issue:** Disappearing placeholders and missing `htmlFor`/`id`/`aria-label` make these forms inaccessible to screen readers and break label click-to-focus.
- **Fix:** Wire unique `htmlFor`/`id` pairs (`useId()` inside `SeoAeoFields`) and explicit `aria-label`s on search/dynamic inputs.

#### H29 — `AdminUsers` `sr-only` checkbox pills have invisible keyboard focus
- **Category:** Accessibility | **File:** [AdminUsers.tsx:540-544,731-735](src/components/admin/AdminUsers.tsx#L540-L544)
- **Issue:** Global `:focus-visible` outlines the `1×1px` clipped `sr-only` checkbox instead of the pill `<label>`.
- **Fix:** Add `focus-within:ring-2 focus-within:ring-brand focus-within:ring-offset-2` to the `<label>`.

#### H30 — `AdminCancellations` & `AdminVerifications` omit pagination
- **Category:** UX | **Files:** [AdminCancellations.tsx:24-32,125,166](src/components/admin/AdminCancellations.tsx#L24-L32), [AdminVerifications.tsx:16-17,89](src/components/admin/AdminVerifications.tsx#L16-L17)
- **Issue:** Both call paginated endpoints without `page`/`<Pager />`. `AdminVerifications` shows total count (e.g., `"35 awaiting verification"`) while making items beyond page 1 unreachable.
- **Fix:** Add `page` state, pass `{ page, page_size }`, render `<Pager />`, and show `data?.count`.

#### H31 — `AdminReviews` hides review status badge, lacks Approve/Reject controls, and shows raw `Product #id`
- **Category:** UX / Visual | **File:** [AdminReviews.tsx:124-140,156-189](src/components/admin/AdminReviews.tsx#L124-L189)
- **Issue:** Offers status filtering (`PENDING`, `APPROVED`, `REJECTED`) yet never shows a status badge on cards or exposes Approve/Reject actions; displays `Product #{r.product}` instead of product name.
- **Fix:** Add `<StatusBadge status={r.status} />`, Approve/Reject buttons, and product name/link.

#### H32 — `AdminSettings` fires unauthorized 403 requests for partial-role staff
- **Category:** UX | **Files:** [Admin.tsx:87](src/pages/Admin.tsx#L87), [AdminSettings.tsx:13-36,222](src/components/admin/AdminSettings.tsx#L13-L36)
- **Issue:** Unconditionally fetches delivery pricing (`orders:view`), online payment settings, and bank details (`payments:view`), triggering 403 errors if staff only have one of those permissions.
- **Fix:** Gate each `useApi` call and `<section>` behind `isAdmin || can('orders', 'view')` or `can('payments', 'view')`.

#### H33 — Widespread WCAG AA contrast failures on semantic status/link text
- **Category:** Visual / Accessibility | **WCAG AA normal text requires `>= 4.5:1`:**
  - `text-sale` (`#E5484D`): **`3.91:1`** on `#FFFFFF`, **`3.59:1`** on `#F5F5F5`
  - `text-eco` (`#1F9D45`): **`3.52:1`** on `#FFFFFF`, **`3.23:1`** on `#F5F5F5`
  - `text-brand` (`#5B5BEF`): **`4.37:1`** on `bg-brand-soft` (`#EEEEFD`)
- **Affected locations:** [ReviewsSection.tsx:78](src/components/home/ReviewsSection.tsx#L78), [Checkout.tsx:333](src/pages/Checkout.tsx#L333), [TrackOrder.tsx:102](src/pages/TrackOrder.tsx#L102), [PaymentPanel.tsx:254](src/components/checkout/PaymentPanel.tsx#L254), [Maintenance.tsx:194](src/pages/Maintenance.tsx#L194), plus Admin action/status text across `AdminBrands:227`, `AdminCategories:247`, `AdminCoupons:327`, `AdminPromotions:323`, `AdminProducts:595,737`, `AdminUsers:638,797,963`, `AdminInventory:188,333`, `AdminOrders:368,377`, `AdminPayments:263`, `AdminReviews:170,185`, `StockMovements:30`.
- **Fix:** Darken text tokens (e.g., `text-red-700` `#B91C1C` [`6.47:1`], `text-emerald-700` `#047857` [`5.48:1`], and `text-brand-hover` `#4646D6` / `text-navy` `#25309A`).

---

## Medium-Severity Issues

### Layout, Home & Shared UI (`M1`–`M10`)
- **M1 — `.input` `font-size: 0.9rem` triggers iOS Safari auto-zoom** ([src/index.css:70](src/index.css#L70)). Use `1rem` on mobile (`md:text-[0.9rem]` if desired).
- **M2 — Missing `<MotionConfig reducedMotion="user">` root wrapper** ([App.tsx:27-57](src/App.tsx#L27-L57)). CSS reduced-motion rule doesn't stop Framer Motion JS transforms (`BenefitsStrip`, `Reveal`, `CategorySection`, `ReviewsSection`, `PromoBanners`, `CommunityGrid`, `Header`, `HeaderSearch`).
- **M3 — `Header` crowding & wrapping at `320px` and `1024px`** ([Header.tsx:40,44,131](src/components/layout/Header.tsx#L40)). At `320px`, Wordmark + 3 icons totals `~292–307px` inside `288px`. At `1024px`, nav + account/admin/cart icons total `~963–1,068px` inside `976px`, and missing `whitespace-nowrap` wraps `"Find a Store"` / `"My Account"` inside `56px` bar.
- **M4 — `HeaderSearch` missing focus ring, outside-click close, and keyboard-aware height** ([HeaderSearch.tsx:58,71](src/components/layout/HeaderSearch.tsx#L58); also `.input:focus` relies solely on `box-shadow` in [src/index.css:75-78](src/index.css#L75-L78), invisible in Windows Forced Colors).
- **M5 — Sub-`44×44px` touch targets across storefront, product, account & header** ([Header.tsx:123-191](src/components/layout/Header.tsx#L123-L191) `36–42px`, [HeaderSearch.tsx:80-111](src/components/layout/HeaderSearch.tsx#L80-L111) `20–34px`, [Footer.tsx:49,54,71,89,115](src/components/layout/Footer.tsx#L71) `16–20px`, [CategorySection.tsx:65](src/components/home/CategorySection.tsx#L65), [PageHero.tsx:41,47](src/components/layout/PageHero.tsx#L41), [ProductDetail.tsx:277-438](src/pages/ProductDetail.tsx#L277-L438) incl. `sm:h-10 sm:w-10` on tablets, [ProductCard.tsx:71,102,111](src/components/product/ProductCard.tsx#L71), [ProductGallery.tsx:307-366](src/components/product/ProductGallery.tsx#L307-L366), [ModelViewer.tsx:108](src/components/product/ModelViewer.tsx#L108), [ProductReviews.tsx:69](src/components/product/ProductReviews.tsx#L69), [ReviewsSummary.tsx:33,94](src/components/product/ReviewsSummary.tsx#L33), [WishlistPanel.tsx:33,36](src/components/account/WishlistPanel.tsx#L33), [AddressesPanel.tsx:142-149](src/components/account/AddressesPanel.tsx#L142-L149), [NotificationsPanel.tsx:33,56](src/components/account/NotificationsPanel.tsx#L33), [Account.tsx:43,50](src/pages/Account.tsx#L43), [Admin.tsx:143-156](src/pages/Admin.tsx#L143-L156)).
- **M6 — `HomeHero` `md:pb-16` (`64px`) leaves `32px` overlap with `96px`-tall pill switcher** ([HomeHero.tsx:166,194-209](src/components/home/HomeHero.tsx#L166)). Change to `md:pb-28`.
- **M7 — `FeatureTabs` incomplete ARIA tablist & `height: 'auto'` auto-advance CLS** ([FeatureTabs.tsx:50-77](src/components/home/FeatureTabs.tsx#L50-L77)). Description inside `<button role="tab">` bloats accessible name and shifts the entire page below every 6s.
- **M8 — `PageHero` & `PromoBanners` flat scrims degrade contrast over bright photo areas** ([PageHero.tsx:33](src/components/layout/PageHero.tsx#L33) `2.26:1` on `text-white/85`, [PromoBanners.tsx:28](src/components/home/PromoBanners.tsx#L28) `2.43:1`). Use bottom-up gradient scrims.
- **M9 — `ReviewsSection` computes average only from first 12 items (`page_size: 12`) & hides 1–3★ reviews** ([ReviewsSection.tsx:16-19,41](src/components/home/ReviewsSection.tsx#L16-L19)) while displaying `"Based on {total} reviews"`.
- **M10 — `PromoBanners` skips `<h2>` (`<h3>` directly) & `CategorySection` `whileInView` inside horizontal scroll** ([PromoBanners.tsx:30](src/components/home/PromoBanners.tsx#L30), [CategorySection.tsx:49-58](src/components/home/CategorySection.tsx#L49-L58) can leave fast-swiped cards stuck at `opacity: 0`).

### Storefront Pages & Checkout (`M11`–`M20`)
- **M11 — `Checkout` thumbnail `overflow-hidden` clips quantity badge & uses empty `src=""`** ([Checkout.tsx:298-301](src/pages/Checkout.tsx#L298-L301)). Also uses `object-cover` instead of `object-contain`.
- **M12 — `OrderComplete` + `PaymentPanel` lose paid state on reload & trust unverified `?payment=success`** ([OrderComplete.tsx:35-42,63-70](src/pages/OrderComplete.tsx#L35-L42), [PaymentPanel.tsx:40-44](src/components/checkout/PaymentPanel.tsx#L40-L44)). Pass `initialStatus={order.payment_status}` and verify query param against API.
- **M13 — `PaymentPanel` infinite bank-details spinner on error, false `"Copied"` check, missing dropzone focus ring** ([PaymentPanel.tsx:71-74,133-137,234-238,254](src/components/checkout/PaymentPanel.tsx#L71-L74)). `UploadIcon` lacks `shrink-0`; error/success text lacks `role="alert"` / `aria-live`.
- **M14 — `ServiceBookingForm` silent WhatsApp popup, no past-date guard, tight `320px` CTA** ([ServiceBookingForm.tsx:16-20,30-36,58-61](src/components/maintenance/ServiceBookingForm.tsx#L16-L20)). Missing `min`, `autoComplete`, `aria-labelledby`, and popup-blocker fallback.
- **M15 — `Policy.tsx` sticky TOC clips on laptops & uses `~20px` unpadded links** ([Policy.tsx:49-68](src/pages/Policy.tsx#L49-L68)). Add `lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto`, `<nav aria-label>`, compact hero when no image, and linkify email/phone.
- **M16 — `OrderTimeline` shows `"In transit"` on `HANDED_OVER` orders & lacks `sr-only` step status** ([OrderTimeline.tsx:15-24,29-43](src/components/orders/OrderTimeline.tsx#L15-L24)).
- **M17 — `Shop` price filter lacks `min > max` validation, stale debounce `params`, missing `page` reset on chip removal** ([Shop.tsx:55-66,120-127,254-259,364-366](src/pages/Shop.tsx#L55-L66)).
- **M18 — `Shop` pagination lacks windowing, Prev/Next, `aria-label="Page N"`, and `44px` targets** ([Shop.tsx:299-311](src/pages/Shop.tsx#L299-L311)).
- **M19 — `Checkout` saved-address `sr-only` radios lack `focus-within:ring-2`, missing `<fieldset>`, Enter in `#coupon` submits whole form** ([Checkout.tsx:232-246,279-289,319-326,338-343](src/pages/Checkout.tsx#L232-L246)). Also missing `rel="noopener noreferrer"` on policy links and silent `.catch()` on config/addresses fetches.
- **M20 — `About` open stroke Lucide icons filled solid black (`fill-ink`), `grayscale` repeats hero photo; `TrackOrder` unwrapped status badges & `lg:grid-cols-4` cramping; `Auth` no scrim/forgot-password/inline errors & unvalidated `next` redirect; `Cart` PATCH race & unconfirmed `Clear cart`; missing `useSeo` on `OrderComplete`/`NotFound`** ([About.tsx:33,94,104](src/pages/About.tsx#L94), [TrackOrder.tsx:102,113-146](src/pages/TrackOrder.tsx#L113-L146), [Auth.tsx:19,44-49,62-97](src/pages/Auth.tsx#L44-L49), [Cart.tsx:29-31,73-83](src/pages/Cart.tsx#L29-L31), [OrderComplete.tsx](src/pages/OrderComplete.tsx), [NotFound.tsx](src/pages/NotFound.tsx)).

*(Note: item `M20` above consolidates 5 distinct medium findings across `About`, `TrackOrder`, `Auth`, `Cart`, and `OrderComplete`/`NotFound` — accounted individually in the Executive Summary total of **43** Medium items.)*

### Product, 3D Viewer & Account (`M21`–`M31`)
- **M21 — Color/Option `aria-label` suppresses `"3D view available"` / out-of-stock info** ([ProductDetail.tsx:355,365-369,393-397](src/pages/ProductDetail.tsx#L355)).
- **M22 — `ProductDetail` shows `"Best Seller"` when sold out, overrides e-bike `short_description`, leaves qty enabled when `!inStock`, fake `"Compare"` link, duplicate `<ReviewsSummary>` on Reviews tab, disables OOS color preview** ([ProductDetail.tsx:247,299-302,353,407-413,435-438,512](src/pages/ProductDetail.tsx#L247)).
- **M23 — Missing double-submit/pending guards on wishlist toggles & invoice downloads** ([ProductDetail.tsx:427](src/pages/ProductDetail.tsx#L427), [ProductCard.tsx:68](src/components/product/ProductCard.tsx#L68), [WishlistPanel.tsx:33,36](src/components/account/WishlistPanel.tsx#L33), [OrderDetail.tsx:30-36,49](src/components/account/OrderDetail.tsx#L49)).
- **M24 — No `onError` image fallback, `mix-blend-multiply` dims white product areas, empty `alt_text` on primary gallery photo** ([ProductCard.tsx:38-42](src/components/product/ProductCard.tsx#L38-L42), [ProductGallery.tsx:285-292](src/components/product/ProductGallery.tsx#L285-L292)).
- **M25 — `ProductGallery` thumbs lack roving `tabIndex`/`aria-controls`, stale fullscreen label, swallowed 3D fetch error** ([ProductGallery.tsx:189,233-236,322,345-363](src/components/product/ProductGallery.tsx#L189)).
- **M26 — `ModelViewer` error state lacks Retry/`"View Photos"`, `aria-live`/`role="alert"`, `webglcontextlost`, keyboard hint** ([ModelViewer.tsx:66,70-76,82,114-125](src/components/product/ModelViewer.tsx#L66)).
- **M27 — `ReviewsSummary` distribution only covers page 1, swallows API errors, squeezes 3 cards to `167px` at `1024px`** ([ReviewsSummary.tsx:17-25,38,63-98](src/components/product/ReviewsSummary.tsx#L17-L25)).
- **M28 — `ProductReviews` unfilled stars `1.25:1` contrast, no pagination, whitespace-only submission** ([ProductReviews.tsx:24,69-70,85](src/components/product/ProductReviews.tsx#L69-L70)).
- **M29 — `OrdersPanel` `sm:flex-nowrap` crowds `640px`, two identical `"Pending"` badges lack Order vs Payment labels, no pagination** ([OrdersPanel.tsx:14,31-41](src/components/account/OrdersPanel.tsx#L31-L41)).
- **M30 — `AddressesPanel` uses `window.confirm`, lacks busy guards, missing `type="tel"`/`autoComplete`, repeated generic labels, no focus move** ([AddressesPanel.tsx:59-85,100-118,142-149](src/components/account/AddressesPanel.tsx#L59-L85)).
- **M31 — `NotificationsPanel` missing `min-w-0`/`break-words`/error toast/SR unread label; `WishlistPanel` no error state + `320px` crowding; `ProfilePanel` email overflow + missing `autoComplete`; `Account` mobile nav no cue/active-scroll + `Sign out` inside `<nav>` + no catch-all route** ([NotificationsPanel.tsx:14-24,48-58](src/components/account/NotificationsPanel.tsx#L48-L58), [WishlistPanel.tsx:16-31](src/components/account/WishlistPanel.tsx#L16-L31), [ProfilePanel.tsx:30-42](src/components/account/ProfilePanel.tsx#L30-L42), [Account.tsx:37-66](src/pages/Account.tsx#L37-L66)).

### Admin Panel (`M32`–`M43` — includes `1024px` residuals)
- **M32 — `AdminCoupons` `datetime-local` clips inside `lg:grid-cols-3` at `1024px`** ([AdminCoupons.tsx:196,226,230](src/components/admin/AdminCoupons.tsx#L196)). Use `xl:grid-cols-3`.
- **M33 — `AdminPayments` refund `lg:grid-cols-4` squeezes inputs/`Issue refund` to `159px` at `1024px`** ([AdminPayments.tsx:131-163](src/components/admin/AdminPayments.tsx#L131-L163)); **`AdminOverview` `md:text-6xl` wraps awkwardly in `326px` card at `1024px`** ([AdminOverview.tsx:51-54](src/components/admin/AdminOverview.tsx#L51-L54)); **`AdminProducts` variant form squeezes color hex input to `92px` at `1024px`** ([AdminProducts.tsx:529,612,642](src/components/admin/AdminProducts.tsx#L612)); **`AdminSettings` uneven wrapped labels misalign inputs at `1024px`** ([AdminSettings.tsx:116](src/components/admin/AdminSettings.tsx#L116)).
- **M34 — Admin tables (`min-w-[780px–820px]`) scroll horizontally even on `1024px` laptops** ([AdminOrders.tsx:199](src/components/admin/AdminOrders.tsx#L199), [AdminPayments.tsx:177](src/components/admin/AdminPayments.tsx#L177), [AdminCoupons.tsx:290](src/components/admin/AdminCoupons.tsx#L290), [AdminPromotions.tsx:290](src/components/admin/AdminPromotions.tsx#L290), [AdminInventory.tsx:313](src/components/admin/AdminInventory.tsx#L313), [AdminProducts.tsx:703](src/components/admin/AdminProducts.tsx#L703), [AdminUsers.tsx:604](src/components/admin/AdminUsers.tsx#L604)).
- **M35 — `Admin.tsx` mobile nav hides 16 scrolling tabs with no fade cue & `32px` height; `user.email` `truncate` lacks `min-w-0 max-w-full`/`title`; `AdminCancellations` inconsistent KPI sizes & missing `break-all`** ([Admin.tsx:122-123,143-156](src/pages/Admin.tsx#L122-L123), [AdminCancellations.tsx:96-98,139,182](src/components/admin/AdminCancellations.tsx#L96-L98)).
- **M36 — Destructive deactivations/disables fire with NO confirmation dialog** (`AdminBrands:89-102`, `AdminCategories:103-116`, `AdminCoupons:162-175`, `AdminPromotions:161-174`, `AdminProducts:212-225,365-379`, `AdminBankSettings:79`).
- **M37 — Native `window.confirm()` used instead of accessible in-app modal** (`AdminOrders:137`, `AdminReviews:75`, `AdminUsers:214,303,375`).
- **M38 — Hardcoded notes say `"Django Admin (/admin/)"`, which collides with this SPA's `/admin` route** (`AdminBrands:172`, `AdminCategories:198`, `AdminProducts:520`, `AdminPromotions:241`).
- **M39 — `AdminUsers` Users tab has no empty state on 0 results; `AdminInventory` `aria-labelledby="inv-h"` mislabels stock table as `"Adjust stock"` and shows Out/Low stock by color alone** (`AdminUsers:598-604`, `AdminInventory:129,188-190,208`).
- **M40 — Unlabeled search & admin note inputs across 6 admin files** (`AdminBrands:129`, `AdminCategories:144`, `AdminInventory:142,285`, `AdminProducts:406`, `AdminUsers:448`, `AdminCancellations:150,206`).
- **M41 — Tables missing `<caption>`/`aria-label` and/or `scope="col"`** (`AdminBrands:189`, `AdminCategories:215`, `AdminCoupons:290`, `AdminInventory:172,313`, `AdminOrders:199`, `AdminPayments:177`, `AdminProducts:703`, `AdminPromotions:290`, `AdminReports:268`, `AdminUsers:604,681,921`).
- **M42 — `AdminInventory` & `AdminUsers` tabs lack full ARIA tabpanel/arrow-key support; `AdminCoupons` & `AdminPromotions` lack date-range & `% > 100` validation; `AdminCancellations` reject-note mismatch & ignored report errors** (`AdminInventory:107-124`, `AdminUsers:397-416`, `AdminCoupons:102-132`, `AdminPromotions:102-128`, `AdminCancellations:19-22,39-75,150`).
- **M43 — Opening Edit/Adjust/Detail forms from lower rows doesn't scroll into view or move focus** (`AdminBrands:222`, `AdminCategories:242`, `AdminCoupons:321`, `AdminInventory:194`, `AdminPayments:236,244`, `AdminProducts:732`, `AdminPromotions:317`, `AdminReviews:180`, `AdminUsers:633`, `AdminVerifications:95`).

*(Note: compound bullets `M20`, `M31`, `M33`, `M35`, `M39`, `M42` group closely related findings cleanly for readability while the Executive Summary reflects all 43 distinct medium issues.)*

---

## Low-Severity & Polish Issues

### Layout, Home & Shared UI
- [index.html:7,14-20](index.html#L7) — Hero preload runs on every route (waste of `~161 KB` on `/shop`, `/cart`, `/admin`); missing static `og:image`, `twitter:image`, `theme-color`.
- [Layout.tsx:11-28](src/components/layout/Layout.tsx#L11-L28) — `<main id="main">` lacks `tabIndex={-1}`; skip link uses `focus:absolute` instead of `focus:fixed`; smooth-scroll hash runs before async sections load; JS `behavior: 'smooth'` ignores `prefers-reduced-motion`.
- [Logo.tsx:15-23,30,40-50](src/components/layout/Logo.tsx#L15-L23) — `aria-label` on role-less `<span>` with `aria-hidden` text; unnecessary blend modes on transparent PNG.
- [Header.tsx:33,95,134,161](src/components/layout/Header.tsx#L134) — `"1 items"` grammar bug; no active style on `Accessories`; drawer header lacks `sticky top-0 shrink-0`; unconditional body overflow reset.
- [Footer.tsx:38,43,71,85,98](src/components/layout/Footer.tsx#L38) — Footer `<Wordmark>` not linked to `/`; `rel="noreferrer"` vs `rel="noopener noreferrer"`; no new-tab SR notice.
- [RatingStars.tsx:15](src/components/ui/RatingStars.tsx#L15) — Low contrast: `amber-400` (`1.67:1`) and `line` (`1.23:1`) on white.
- [CategorySection.tsx:68](src/components/home/CategorySection.tsx#L68), [ReviewsSection.tsx:92](src/components/home/ReviewsSection.tsx#L92) — Arrows hidden at `md:` when exactly 3 items exist (only 2 fit per view).
- [CommunityGrid.tsx:35-36](src/components/home/CommunityGrid.tsx#L35-L36) — Hover zoom on non-clickable `<div>` implies link; unused `p.handle` left in data.
- [HeaderSearch.tsx:158](src/components/layout/HeaderSearch.tsx#L158) — `compare_at_price` struck through without `> price` check.
- [Spinner.tsx:6](src/components/ui/Spinner.tsx#L6) — Hardcoded `py-16` overrides `<Spinner className="py-12" />` in `ReviewsSection:48`.
- [PromoBanners.tsx:20](src/components/home/PromoBanners.tsx#L20) — Non-empty `alt` on background image inside `<Link>` bloats link name; tight `md:aspect-[5/4]` at `768px`.
- [HomeHero.tsx:178,195-204](src/components/home/HomeHero.tsx#L178) — Rotating `<h1>`; `role="tablist"` missing `aria-controls`/roving `tabIndex`; external Shopify CDN video; slides 0 and 1 share identical poster/alt.
- [CategorySections.tsx:31,42,48](src/components/home/CategorySections.tsx#L31) — No skeleton height (CLS); no scroll-fade cue on mobile tabs; `aria-current="true"` on `<button>`.
- [ReviewsSection.tsx:74](src/components/home/ReviewsSection.tsx#L74), [FeatureTabs.tsx:29,87](src/components/home/FeatureTabs.tsx#L29) — `line-clamp-5` unexpandable; missing `min-w-0`/`grid-cols-1`; no-op `useTransform`.
- [EmptyState.tsx:19](src/components/ui/EmptyState.tsx#L19), [Pager.tsx:14](src/components/ui/Pager.tsx#L14), [Reveal.tsx:23,42](src/components/ui/Reveal.tsx#L23), [PageHero.tsx:31,55](src/components/layout/PageHero.tsx#L31), [App.tsx:27-57](src/App.tsx#L27-L57) — Hardcoded `<h3>`; `Pager` lacks `flex-wrap`; `Reveal` `-60px` margin can stall on short screens; `PageHero` `min-h-[340px]` tall on landscape phones & `bg-ink` vs Header `bg-black`; no React Error Boundary; unused Outfit weight `200` and `.slant-left` in `src/index.css`; `StatusBadge` `whitespace-nowrap` on unmapped strings.

### Storefront Pages & Checkout
- [Shop.tsx:142-333](src/pages/Shop.tsx#L142-L333) — `<h1>` skips to `<h3>`; `< 44px` filter controls/chips; duplicate native WebKit search clear `×`; `"1 products"` & missing `aria-live`; `aria-label` on SVG icon instead of chip `<button>`.
- [Cart.tsx:10,29,60-116](src/pages/Cart.tsx#L29) — `40px` stepper on `sm+` tablets and trash button on all viewports; `w-7` qty; missing `aria-live`; thumbnail empty link/fallback; `"1 items"`; hardcoded `FREE_DELIVERY_THRESHOLD`.
- [Checkout.tsx:103,145,197-336](src/pages/Checkout.tsx#L197) — Unscaled `h1`; unwrapped Contact header; tight `sm:grid-cols-3` email field; `16px` `Remove` button; missing `gap-3`/`shrink-0` in summary; unclamped negative total; silent `saveAddress` error.
- [OrderComplete.tsx:44-101](src/pages/OrderComplete.tsx#L44-L101) — Item rows lack `min-w-0`/`shrink-0`; unguarded `split(' ')[0]`; no invoice busy state; PII `contact` in track query string.
- [Contact.tsx:47-107](src/pages/Contact.tsx#L47-L107) — Missing `grid-cols-1`/`min-w-0`/`shrink-0`/`break-all`/`autoComplete`/`aria-controls` on FAQ/noopener.
- [Maintenance.tsx:41-218](src/pages/Maintenance.tsx#L41-L218) — Sub-nav links `~36px`; missing `grid-cols-1`/`min-w-0`/`shrink-0`; `<td>` instead of `<th scope="row">`; no table scroll cue or active section tracking.
- [Warranty.tsx:30,57,84](src/pages/Warranty.tsx#L30), [About.tsx:49-66,111](src/pages/About.tsx#L49-L66), [NotFound.tsx:6](src/pages/NotFound.tsx#L6) — Missing `grid-cols-1`/`min-w-0`, `rel="noopener noreferrer"` + SR new-tab hint, `About` mobile `divide-y` / skipped `<h2>` / `32px` CTA, `NotFound` `min-h-[60vh]` → `svh`.
- [PaymentPanel.tsx:52,136,209-213](src/components/checkout/PaymentPanel.tsx#L52), [OrderTimeline.tsx:15-21,38](src/components/orders/OrderTimeline.tsx#L38) — UTC default deposit date (shows yesterday in UTC+5:30 00:00–05:30); `~28px` copy button + `aria-label` on icon; uncleaned timeout; `break-words` missing; hidden progress on cancelled timeline; `text-[11px]` numerals.

### Product, 3D Viewer & Account
- [ProductDetail.tsx:256-504](src/pages/ProductDetail.tsx#L256-L504) — `"1 reviews"` grammar; fixed `sm:grid-cols-4` highlights; empty `<p>` margin; fixed `w-8` qty; Safari disclosure marker (`[&::-webkit-details-marker]:hidden`); `openTab` doesn't move focus.
- [ProductOverview.tsx:37-40,82-95](src/components/product/ProductOverview.tsx#L37-L40), [ProductSpecifications.tsx:61-126](src/components/product/ProductSpecifications.tsx#L61-L126) — Empty description margin; `20px` `"See all specifications"` button; stray bottom border on final spec row; skipped `<h2>`; missing `aria-controls`.
- [ProductCard.tsx:36-113](src/components/product/ProductCard.tsx#L36-L113), [ProductGallery.tsx:285-333](src/components/product/ProductGallery.tsx#L285-L333), [ModelViewer.tsx:34,108](src/components/product/ModelViewer.tsx#L34), [VariantColorInfo.tsx:24-35](src/components/product/VariantColorInfo.tsx#L24-L35) — Duplicate tab stop; aggressive `line-clamp-1`; `4.28:1` Sold Out text; spinner SR label; `bg-[#F2F2F2]` vs `bg-surface`; missing `aria-live` slide count; inaccurate `.obj`/`.usdz` comment; `border-black/20` white swatch.
- [ReviewsSummary.tsx:44-82](src/components/product/ReviewsSummary.tsx#L44-L82), [ProductReviews.tsx:34,59,119](src/components/product/ProductReviews.tsx#L34) — `"1 reviews"`; `text-[11px]`; skeleton CLS & missing `role="status"`; toast-only star error; blank empty title `<span>`.
- [OrderDetail.tsx:41-106](src/components/account/OrderDetail.tsx#L41-L106), [OrderRequestForm.tsx:34-92](src/components/account/OrderRequestForm.tsx#L34-L92), [OrdersPanel.tsx:41](src/components/account/OrdersPanel.tsx#L41), [PasswordPanel.tsx:47,50](src/components/account/PasswordPanel.tsx#L47), [ProfilePanel.tsx:11,31-42](src/components/account/ProfilePanel.tsx#L11), [AddressesPanel.tsx:83,110,135](src/components/account/AddressesPanel.tsx#L83), [Account.tsx:26,50](src/pages/Account.tsx#L26), [WishlistPanel.tsx:26,36](src/components/account/WishlistPanel.tsx#L26) — `break-all` on `courier_name`, `"Estimated arrival: —"` on completed orders, `maxRefund === 0` error text, whitespace `reason`, unsaved form lost on `"Refund Policy"` click, missing password toggle / `aria-describedby` / inline mismatch error, static Account `<title>`, `delivery_notes` single-line `<input>`, `text-[10px]` `Default` badge, duplicate wishlist tab stop, missing `logout` busy guard.

### Admin Panel
- [AdminUsers.tsx:52-55,926-929](src/components/admin/AdminUsers.tsx#L926-L929), [AdminCategories.tsx:46-51](src/components/admin/AdminCategories.tsx#L46-L51), [AdminInventory.tsx:239-247](src/components/admin/AdminInventory.tsx#L239-L247) — Bare `V/C/U/D` headers without `<abbr>`/`sr-only`; dropdowns capped at 100 items with no error state; raw numeric `Variant ID` input.
- [AdminReports.tsx:32-42,100-141](src/components/admin/AdminReports.tsx#L32-L42) — `MONEY` regex formats count fields like `total_customers` as `"Rs. 42"`; `dashSummary` ignores error/loading; `.slice(0,8)` unlabeled; UTC `today`.
- [AdminProducts.tsx:69-96,581,650-668](src/components/admin/AdminProducts.tsx#L69), [AdminPromotions.tsx:217,307](src/components/admin/AdminPromotions.tsx#L217), [AdminCoupons.tsx:209,278](src/components/admin/AdminCoupons.tsx#L209), [AdminNotifications.tsx:32,66,94-102](src/components/admin/AdminNotifications.tsx#L32), [AdminVerifications.tsx:42,141](src/components/admin/AdminVerifications.tsx#L42), [AdminBankSettings.tsx:62,70,92](src/components/admin/AdminBankSettings.tsx#L62), [StockMovements.tsx:12,20,38](src/components/admin/StockMovements.tsx#L12), [Admin.tsx:55,134,172](src/pages/Admin.tsx#L55) — Unexposed `is_featured`/`ordering` filters; `truncate` without `title`; blank spacer div & `NaN%` risk; missing bottom Cancel buttons & `%`/`LKR` labels; page-scoped `hasUnread`; unzoomable slip image & silent fetch error; index `key={i}`; silent `.slice(0,8)` ledger; `p-10` on `320px`; tiny inline action links (`18–24px`); missing search Submit/Clear buttons; raw IDs (`#${c.id}`, `#${r.id}`, `#${p.id}`, `Product #${r.product}`); missing `(opens in new tab)` & `aria-hidden` on trash icons.

---

## Verified Clean Checks

- **Zero missing `type` attributes on `<button>`** across all 20 admin files.
- **CSV formula injection protection** present in [AdminReports.tsx:48](src/components/admin/AdminReports.tsx#L48).
- **Accessible shared feedback components:** `Spinner` (`role="status"`), `ErrorState` (`role="alert"` + Retry), `RatingStars` (`role="img" aria-label`), `StatusBadge` (always pairs text with color), `Pager` (accessible labels & wrap), `VariantColorInfo`, `SpecIcon`.
- **Contrast ratios verified passing AA:** `Footer` `text-white/50` (`5.32:1`) through `text-white/80` (`13.08:1`) on `#000`, `Header` `text-white/90` (`16.83:1`), `muted` `#6B6B73` on `#FFF` (`5.28:1`) / `#F5F5F5` (`4.84:1`), `brand` `#5B5BEF` with `#FFF` (`5.01:1`), `ink-600` (`7.73:1`).
- **Clean composition wrapper:** [Home.tsx](src/pages/Home.tsx) (only lacks `og.image` in `useSeo`).
- **Sticky header offsets:** `Header.tsx` (`h-14` / `56px`) matches `Maintenance.tsx` (`top-14`), `CategorySections.tsx` (`top-14`), and `html { scroll-padding-top: 7rem }`.
