# Responsiveness Audit Report — Arrow Ventures Web Frontend

This report documents all responsiveness-related UI errors found by auditing the React + Vite + Tailwind CSS 3.4 storefront (`src/`) across screen sizes:

- **Small phones:** `320px`
- **Standard phones:** `375px – 414px`
- **Tablets:** `640px` (`sm`) – `768px` (`md`)
- **Desktops:** `1024px` (`lg`) – `1280px+` (`xl` / `max-w-site`)
- **Short / landscape phones:** viewport height `<= 420px`

> **Note:** No source files under `src/` were modified during this audit. All findings are code-verified from the current repository state. Note that `.btn-primary`, `.btn-outline`, and `.btn-accent` in [src/index.css](src/index.css) all set `white-space: nowrap;`.

---

## Executive Summary

- **Total issues identified:** **18** (**7 High**, **7 Medium**, **4 Low**)

| ID | File | Affected Viewports | Severity | Summary |
| --- | --- | --- | --- | --- |
| **H1** | [OrderTimeline.tsx](src/components/orders/OrderTimeline.tsx) | `320px – 480px` | High | Fixed 6-column grid crushes labels into ~38px cells; `HANDED_OVER` unmapped |
| **H2** | [Shop.tsx](src/pages/Shop.tsx) | `320px – 1024px+` | High | Min/Max price inputs lack `min-w-0` and overflow sidebar/drawer |
| **H3** | [Shop.tsx](src/pages/Shop.tsx) | `320px – 767px` | High | Pagination buttons have no `flex-wrap`/`shrink-0` and overflow horizontally |
| **H4** | [HomeHero.tsx](src/components/home/HomeHero.tsx) | `320px` & landscape phones | High | Bottom slide pill overflows `320px`; `min-h-[560px]` exceeds landscape height |
| **H5** | [PromoBanners.tsx](src/components/home/PromoBanners.tsx) | `320px – 360px` | High | Fixed `aspect-[4/3]` + `overflow-hidden` clips banner text and CTA |
| **H6** | [HeaderSearch.tsx](src/components/layout/HeaderSearch.tsx) | `< 640px` & short screens | High | Close button hidden on mobile; dropdown lacks `max-h` + `overflow-y-auto` |
| **H7** | [Maintenance.tsx](src/pages/Maintenance.tsx) | All screen sizes | High | Sticky sub-nav uses `top-[72px]` below a `56px` (`h-14`) header (16px gap) |
| **M1** | [AdminCancellations.tsx](src/components/admin/AdminCancellations.tsx) | `320px – 414px` | Medium | `grid-cols-3` summary KPIs overflow LKR values; outer grid lacks `min-w-0` |
| **M2** | [Checkout.tsx](src/pages/Checkout.tsx) | `320px – 375px` | Medium | `nowrap` submit button overflows summary card; missing `min-w-0` / `grid-cols-1` |
| **M3** | [Cart.tsx](src/pages/Cart.tsx), [WishlistPanel.tsx](src/components/account/WishlistPanel.tsx) | `320px`, `640px` | Medium | Unwrapped row controls cramped beside fixed `w-24` thumbnail |
| **M4** | [Account.tsx](src/pages/Account.tsx), [OrdersPanel.tsx](src/components/account/OrdersPanel.tsx), [AddressesPanel.tsx](src/components/account/AddressesPanel.tsx), [OrderRequestForm.tsx](src/components/account/OrderRequestForm.tsx) | `320px – 414px` | Medium | Unscaled `text-5xl` greeting, `w-28` total column, non-wrapping button pairs |
| **M5** | [AdminInventory.tsx](src/components/admin/AdminInventory.tsx) | `320px – 640px` | Medium | Stock table missing `overflow-x-auto`; non-wrapping form action buttons |
| **M6** | [AdminOverview.tsx](src/components/admin/AdminOverview.tsx), [AdminVerifications.tsx](src/components/admin/AdminVerifications.tsx), [AdminReports.tsx](src/components/admin/AdminReports.tsx) | `320px – 480px` | Medium | Unscaled KPI/currency text, missing `min-w-0`/`break-words`, cramped alert rows |
| **M7** | [OrderComplete.tsx](src/pages/OrderComplete.tsx), [OrderDetail.tsx](src/components/account/OrderDetail.tsx), [PaymentPanel.tsx](src/components/checkout/PaymentPanel.tsx) | `320px – 414px` | Medium | Missing `grid-cols-1`/`min-w-0`, unscaled `text-5xl`, long unbroken strings |
| **L1** | [PageHero.tsx](src/components/layout/PageHero.tsx) | `320px – 375px` | Low | Breadcrumb row lacks `flex-wrap` |
| **L2** | [Policy.tsx](src/pages/Policy.tsx) | `320px – 480px` | Low | Missing `grid-cols-1`/`min-w-0`; long URLs/emails lack `break-words` |
| **L3** | [Auth.tsx](src/pages/Auth.tsx), [NotFound.tsx](src/pages/NotFound.tsx) | `320px`, mobile browsers | Low | `100vh` instead of `100svh`, unscaled `text-5xl`, non-wrapping CTA row |
| **L4** | [ProductDetail.tsx](src/pages/ProductDetail.tsx), [Cart.tsx](src/pages/Cart.tsx) | Touch devices | Low | Quantity `−` / `+` buttons below recommended `44×44px` tap target |

---

## High-Severity UI Responsiveness Errors

### H1 — Order progress timeline crushed into ~38px columns on phones
- **File:** [src/components/orders/OrderTimeline.tsx](src/components/orders/OrderTimeline.tsx#L26-L41)
- **Affected Viewports:** `320px – 480px`
- **Code:**
  ```tsx
  <ol className="grid grid-cols-6 gap-1" aria-label="Order progress">
  ```
- **Issue:** Inside `TrackOrder` (`px-4` + `p-6`, leaving `240px` inner width at `320px`), 6 equal columns are only ~`37px` wide each. Multi-character step labels (`"Confirmed"`, `"Processing"`, `"Delivered"`) collide, wrap mid-word, or overflow horizontally. Additionally, `'HANDED_OVER'` is missing from the `steps` array, so handed-over orders resolve `current = -1` and show 0 completed steps.
- **Suggested Fix:** Switch to a vertical stacked timeline below `sm` and keep the 6-column horizontal bar on `sm+`, and map `HANDED_OVER` to the appropriate step index:
  ```tsx
  <ol className="flex flex-col gap-3 sm:grid sm:grid-cols-6 sm:gap-1" aria-label="Order progress">
  ```

### H2 — Shop Min/Max price inputs overflow filter sidebar and mobile drawer
- **File:** [src/pages/Shop.tsx](src/pages/Shop.tsx#L168-L172)
- **Affected Viewports:** `320px – 1024px+`
- **Code:**
  ```tsx
  <div className="mt-3 flex items-center gap-2">
    <input className="input" inputMode="numeric" placeholder="Min" ... />
    <span className="text-muted">–</span>
    <input className="input" inputMode="numeric" placeholder="Max" ... />
  </div>
  ```
- **Issue:** HTML `<input>` elements default to `size="20"` intrinsic width (~`140px+` each). Inside a flex row without `min-w-0`, both inputs refuse to shrink and overflow the `240px` desktop sidebar (`lg:grid-cols-[240px_1fr]`) as well as the `~227px` inner width of the mobile filter drawer on `320px` screens.
- **Suggested Fix:** Add `min-w-0 flex-1` to both price inputs:
  ```tsx
  <input className="input min-w-0 flex-1" ... />
  ```

### H3 — Shop pagination row overflows horizontally with many pages
- **File:** [src/pages/Shop.tsx](src/pages/Shop.tsx#L282-L295)
- **Affected Viewports:** `320px – 767px`
- **Code:**
  ```tsx
  <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
    {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
      <button key={n} type="button" ... className="h-10 w-10 rounded-full ...">
  ```
- **Issue:** Every page number renders inside a single non-wrapping flex row without `flex-wrap` or `shrink-0`. Once `pages >= 7`, buttons compress or overflow a `320px` viewport.
- **Suggested Fix:** Add `flex-wrap` to `<nav>` and `shrink-0` to each button (or adopt windowed pagination / `Pager`):
  ```tsx
  <nav className="mt-10 flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
  ```

### H4 — Home hero bottom switcher overflows `320px` and `min-h-[560px]` exceeds landscape phones
- **File:** [src/components/home/HomeHero.tsx](src/components/home/HomeHero.tsx#L34), [L101](src/components/home/HomeHero.tsx#L101), [L129-L147](src/components/home/HomeHero.tsx#L129-L147)
- **Affected Viewports:** `320px` phones & landscape phones (`height <= 420px`)
- **Code:**
  ```tsx
  <section className="relative isolate h-[calc(100svh-6.25rem)] max-h-[720px] min-h-[560px] ...">
  ...
  <div className="flex gap-1 rounded-full bg-white p-1.5 ...">
    {heroSlides.map((s, i) =>
      <button className="... h-12 w-[68px] ... sm:h-[60px] sm:w-[88px]">
  ```
- **Issue:** Four `68px` buttons (`272px`) + gaps (`12px`) + container padding (`12px`) + outer `px-4` (`32px`) = **`328px`**, overflowing `320px` screens (and overflowing `375px` if more slides are added). On short landscape phones, `min-h-[560px]` forces vertical overflow and the `absolute bottom-6` pill can sit too close to / overlap hero CTA content.
- **Suggested Fix:** Add `no-scrollbar max-w-full overflow-x-auto` to the pill container, make buttons `w-14 shrink-0 sm:w-[88px]`, and scale hero min-height (`min-h-[480px] sm:min-h-[560px]`).

### H5 — Promo banners clip text and CTA button on narrow phones
- **File:** [src/components/home/PromoBanners.tsx](src/components/home/PromoBanners.tsx#L20-L36)
- **Affected Viewports:** `320px – 360px`
- **Code:**
  ```tsx
  <Link className="... flex aspect-[4/3] overflow-hidden rounded-3xl ... md:aspect-[5/4] lg:aspect-[4/3]">
    ...
    <div className="mt-auto p-6 md:p-9">
      <h3 className="text-[1.9rem] font-bold ...">{b.title}</h3>
      <p className="mt-2 max-w-sm text-[15px] ...">{b.text}</p>
      <span className="mt-5 inline-flex ... px-5 py-2.5 text-sm ...">{b.cta.label}</span>
    </div>
  </Link>
  ```
- **Issue:** At `320px` (`288px` card width after `px-4`), `aspect-[4/3]` limits total card height to `216px` (`168px` inner height after `p-6`). A heading + 2-line description + button requires ~`185px – 205px`, so `overflow-hidden` clips the top of the heading or text inside the banner.
- **Suggested Fix:** Replace fixed mobile aspect ratio with a minimum height (`min-h-[260px] sm:aspect-[4/3]`) and tighten mobile padding/heading size (`p-5 sm:p-6 md:p-9` and `text-2xl sm:text-[1.9rem] md:text-[2.3rem]`).

### H6 — Header search overlay hides Close button on mobile and cannot scroll
- **File:** [src/components/layout/HeaderSearch.tsx](src/components/layout/HeaderSearch.tsx#L57), [L85-L87](src/components/layout/HeaderSearch.tsx#L85-L87)
- **Affected Viewports:** `< 640px` and short/landscape phones
- **Code:**
  ```tsx
  className="absolute inset-x-0 top-full border-b border-line bg-white ..."
  ...
  <button type="button" onClick={onClose} className="hidden ... sm:block">
    Close
  </button>
  ```
- **Issue:** Below `640px`, the `Close` button is completely hidden and there is no backdrop overlay to tap-dismiss (users must re-tap the magnifying glass icon). In addition, the dropdown has no `max-h` or `overflow-y-auto`, so search results extending beyond viewport height cannot be scrolled into view when the mobile keyboard is open or on landscape phones.
- **Suggested Fix:** Always render a compact close icon/button on mobile (`<XIcon />` with `aria-label="Close search"`), and add `max-h-[calc(100svh-3.5rem)] overflow-y-auto` to the search panel container.

### H7 — Maintenance sticky sub-nav leaves a 16px gap beneath the header
- **File:** [src/pages/Maintenance.tsx](src/pages/Maintenance.tsx#L26)
- **Affected Viewports:** All screen sizes (`320px – 1440px+`)
- **Code:**
  ```tsx
  <nav aria-label="On this page" className="sticky top-[72px] z-30 border-b border-line bg-white/95 backdrop-blur">
  ```
- **Issue:** `Header.tsx` (line 42) renders at `h-14` (`56px`), not `72px`. As users scroll, page content bleeds through a `16px` gap between the header bottom and the sticky page nav.
- **Suggested Fix:** Change `top-[72px]` to `top-14`.

---

## Medium-Severity UI Responsiveness Errors

### M1 — Admin cancellations summary forces 3 cramped columns at `320px`
- **File:** [src/components/admin/AdminCancellations.tsx](src/components/admin/AdminCancellations.tsx#L61), [L70](src/components/admin/AdminCancellations.tsx#L70)
- **Affected Viewports:** `320px – 414px`
- **Code:**
  ```tsx
  <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
  ...
  <dl className="mt-4 grid grid-cols-3 gap-4 border-y border-line py-5">
    ...
    <div><dt className="text-xs text-muted">Refunded</dt><dd className="text-xl font-extrabold">{formatLKR(...)}</dd></div>
  </dl>
  ```
- **Issue:** Three columns at `320px` (`288px` inner width minus `32px` gaps) give each stat only ~`85px`. Formatted LKR values like `Rs. 450,000` overflow adjacent columns. The outer grid also omits `grid-cols-1` and `min-w-0`.
- **Suggested Fix:** Use `grid-cols-1 sm:grid-cols-3` for the summary `<dl>` and `grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]` with `min-w-0` on grid children.

### M2 — Checkout `nowrap` submit button and coupon field risk horizontal overflow
- **File:** [src/pages/Checkout.tsx](src/pages/Checkout.tsx#L188), [L310-L316](src/pages/Checkout.tsx#L310-L316), [L334-L337](src/pages/Checkout.tsx#L334-L337)
- **Affected Viewports:** `320px – 375px`
- **Code:**
  ```tsx
  <form onSubmit={placeOrder} className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
  ...
  <div className="relative flex-1">
    <input id="coupon" className="input pl-9 uppercase" ... />
  </div>
  ...
  <button type="submit" className="btn-primary mt-5 w-full" disabled={placing}>
    {placing ? 'Placing order…' : `Place Order · ${formatLKR(total)}`}
  </button>
  ```
- **Issue:** Because `.btn-primary` enforces `white-space: nowrap`, labels like `"Place Order · Rs. 1,450,000"` exceed the `240px` inner width of the `p-6` summary card at `320px`. The coupon `.relative.flex-1` wrapper lacks `min-w-0`, and the checkout grid omits `grid-cols-1` / `min-w-0`.
- **Suggested Fix:** Add `whitespace-normal text-center px-4` to the submit button, `min-w-0` to `.relative.flex-1` and both grid columns, and `grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px]` on `<form>`.

### M3 — Cart & Wishlist item cards crowd action controls beside fixed thumbnails
- **Files:**
  - [src/pages/Cart.tsx](src/pages/Cart.tsx#L43), [L56-L84](src/pages/Cart.tsx#L56-L84)
  - [src/components/account/WishlistPanel.tsx](src/components/account/WishlistPanel.tsx#L23-L42)
- **Affected Viewports:** `320px` (Cart & Wishlist) and `640px – 767px` (Wishlist 2-column grid)
- **Code:**
  ```tsx
  // Cart.tsx
  <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_400px]">
  ...
  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">

  // WishlistPanel.tsx
  <ul className="grid gap-4 sm:grid-cols-2">
    <li className="flex gap-4 rounded-2xl bg-surface p-4">
      <Link className="h-20 w-24 shrink-0 ...">
  ```
- **Issue:** At `320px` (and in `WishlistPanel` `sm:grid-cols-2` at `640px`), the fixed `w-24` (`96px`) thumbnail leaves only `144px – 176px` for unwrapped controls (price + quantity stepper + delete icon in Cart; `nowrap` `"Add to cart"` button + trash icon in Wishlist). `Cart`'s outer grid also lacks `grid-cols-1` / `min-w-0`.
- **Suggested Fix:** Add `flex-wrap` to the Cart item action row and `grid-cols-1` / `min-w-0` to the outer grid. In `WishlistPanel`, change `sm:grid-cols-2` to `md:grid-cols-2`, add `min-w-0` on the flex body, and add `flex-wrap` on the action row.

### M4 — Account heading, order history rows, and form action button pairs overflow narrow phones
- **Files:**
  - [src/pages/Account.tsx](src/pages/Account.tsx#L32-L54) — unscaled `text-5xl` greeting (`Hi, {user.first_name}`) overflows `320px` for longer names; nav lacks `no-scrollbar`; parent grid lacks `grid-cols-1`.
  - [src/components/account/OrdersPanel.tsx](src/components/account/OrdersPanel.tsx#L31-L42) — `min-w-[180px]` + fixed `w-28` (`112px`) total column clips large LKR amounts and wraps awkwardly on `320px`.
  - [src/components/account/AddressesPanel.tsx](src/components/account/AddressesPanel.tsx#L115) — `<div className="flex gap-3 sm:col-span-2">` with `nowrap` `"Save address"` + `"Cancel"` overflows inside `p-5` (`248px` inner width at `320px`).
  - [src/components/account/OrderRequestForm.tsx](src/components/account/OrderRequestForm.tsx#L80) — `<div className="flex gap-3">` with `nowrap` `"Submit request"` + `"Back"` lacks `flex-wrap`.
- **Suggested Fix:** Scale `Account` heading to `text-3xl sm:text-5xl` with `break-words`, add `no-scrollbar` to `<nav>` and `grid-cols-1` to the grid; use `min-w-0` and `shrink-0` (without fixed `w-28`) in `OrdersPanel`; add `flex-wrap` to button groups in `AddressesPanel` and `OrderRequestForm`.

### M5 — Admin Inventory stock table lacks horizontal scroll wrapper
- **File:** [src/components/admin/AdminInventory.tsx](src/components/admin/AdminInventory.tsx#L42), [L46](src/components/admin/AdminInventory.tsx#L46), [L59-L84](src/components/admin/AdminInventory.tsx#L59-L84), [L110-L113](src/components/admin/AdminInventory.tsx#L110-L113)
- **Affected Viewports:** `320px – 640px`
- **Code:**
  ```tsx
  <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
  ...
  <table className="w-full text-sm">
  ...
  <div className="flex gap-2">
    <button type="submit" className="btn-primary">Save adjustment</button>
    <button type="button" className="btn-outline">Cancel</button>
  </div>
  ```
- **Issue:** Unlike `AdminOrders` and `AdminPayments`, the stock levels `<table>` has no `<div className="overflow-x-auto">` wrapper, so long product names/SKUs can push the layout wide. The outer grid lacks `grid-cols-1` / `min-w-0`, and the `Save adjustment` + `Cancel` button pair (`nowrap`) lacks `flex-wrap` inside `p-6` (`240px` inner width at `320px`).
- **Suggested Fix:** Wrap `<table>` in `overflow-x-auto`, add `grid-cols-1` and `min-w-0` on grid children, and add `flex-wrap` to the button row and filter pill group.

### M6 — Admin Overview, Verifications, and Reports sizing/wrapping issues on phones
- **Files:**
  - [src/components/admin/AdminOverview.tsx](src/components/admin/AdminOverview.tsx#L47), [L75-L83](src/components/admin/AdminOverview.tsx#L75-L83) — `text-4xl md:text-6xl` LKR revenue can wrap/overflow at `320px` inside `p-6`; alert timestamp uses `shrink-0` in a horizontal row beside long messages.
  - [src/components/admin/AdminVerifications.tsx](src/components/admin/AdminVerifications.tsx#L56), [L79-L86](src/components/admin/AdminVerifications.tsx#L79-L86) — outer grid lacks `grid-cols-1`/`min-w-0`; `font-mono text-xl` order number and `text-3xl` amount lack `break-words` / mobile scale.
  - [src/components/admin/AdminReports.tsx](src/components/admin/AdminReports.tsx#L56-L74) — filter control wrappers inside `flex-wrap` lack `w-full sm:w-auto`, producing uneven ragged rows on phones.
- **Suggested Fix:** Use `text-3xl sm:text-4xl md:text-6xl break-words` on large revenue/payment KPIs, stack alert timestamps below message text on `< sm`, add `grid-cols-1` + `min-w-0` in `AdminVerifications`, and apply `w-full sm:w-auto` to report filter controls.

### M7 — Order Complete, Order Detail, and PaymentPanel long-string & grid issues
- **Files:**
  - [src/pages/OrderComplete.tsx](src/pages/OrderComplete.tsx#L42), [L45](src/pages/OrderComplete.tsx#L45), [L58-L62](src/pages/OrderComplete.tsx#L58-L62) — outer grid lacks `grid-cols-1`/`min-w-0`; unscaled `text-5xl` heading on `320px`.
  - [src/components/account/OrderDetail.tsx](src/components/account/OrderDetail.tsx#L43), [L68](src/components/account/OrderDetail.tsx#L68), [L89-L95](src/components/account/OrderDetail.tsx#L89-L95) — `font-mono` order number, recipient address, and courier tracking number lack `break-words` / `break-all`; inner grid lacks `grid-cols-1`/`min-w-0`.
  - [src/components/checkout/PaymentPanel.tsx](src/components/checkout/PaymentPanel.tsx#L176), [L206](src/components/checkout/PaymentPanel.tsx#L206) — bank account number button lacks `break-all text-left`, and `nowrap` `"Submit slip for verification"` button sits close to the `240px` inner limit at `320px`.
- **Suggested Fix:** Add `grid-cols-1` and `min-w-0` on both grids, `text-3xl sm:text-5xl` on `OrderComplete`'s heading, `break-words`/`break-all` on mono identifiers/addresses, and `whitespace-normal text-center` on the slip submit button.

---

## Low-Severity / Polish Responsiveness Issues

### L1 — `PageHero` breadcrumbs do not wrap
- **File:** [src/components/layout/PageHero.tsx](src/components/layout/PageHero.tsx#L38)
- **Affected Viewports:** `320px – 375px`
- **Issue:** `<motion.nav ... className="flex items-center gap-2 text-xs text-white/85">` omits `flex-wrap`, so long page titles (e.g., `Maintenance & Repairs` or policy titles) can overflow horizontally.
- **Suggested Fix:** Add `flex-wrap` to the breadcrumb `<motion.nav>`.

### L2 — `Policy` page missing `grid-cols-1`/`min-w-0` and URL wrapping
- **File:** [src/pages/Policy.tsx](src/pages/Policy.tsx#L45), [L65-L66](src/pages/Policy.tsx#L65-L66)
- **Affected Viewports:** `320px – 480px`
- **Issue:** The grid omits `grid-cols-1` and `min-w-0` on `<article>`, and long inline emails/URLs inside policy prose can push horizontal scroll if not given `break-words`.
- **Suggested Fix:** Use `grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)]` and add `min-w-0 break-words` on `<article>`.

### L3 — `Auth` viewport unit & heading scale; `NotFound` button wrap
- **Files:** [src/pages/Auth.tsx](src/pages/Auth.tsx#L40), [L52](src/pages/Auth.tsx#L52) and [src/pages/NotFound.tsx](src/pages/NotFound.tsx#L10)
- **Affected Viewports:** `320px`, mobile browsers with dynamic toolbars
- **Issue:** `Auth` uses `min-h-[calc(100vh-108px)]` (legacy `vh` and wrong header offset instead of `100svh` minus `3.5rem`) and unscaled `text-5xl` heading `"Create account"` on `320px`. `NotFound` renders `<div className="mt-6 flex gap-3">` without `flex-wrap justify-center`.
- **Suggested Fix:** Use `min-h-[calc(100svh-3.5rem)]` and `text-3xl sm:text-5xl` in `Auth`; add `flex-wrap justify-center` in `NotFound`.

### L4 — Quantity stepper buttons below `44×44px` mobile touch target
- **Files:** [src/pages/ProductDetail.tsx](src/pages/ProductDetail.tsx#L323-L329), [src/pages/Cart.tsx](src/pages/Cart.tsx#L71-L77)
- **Affected Viewports:** Touch devices (`320px – 768px`)
- **Issue:** `−` / `+` buttons use `px-3 py-1.5` (`ProductDetail`, ~`26px` tall) and `p-2.5` (`Cart`, ~`34px` square), below the recommended `44×44px` mobile tap target.
- **Suggested Fix:** Increase button sizing to `flex h-10 w-10 items-center justify-center` (or `h-11 w-11` on mobile).

---

## Components Audited With No Responsiveness Issues Found

The following components already use sound responsive patterns (`min-w-0`, wrapping, proper mobile grid bases, or horizontal scroll wrappers):

- [Header.tsx](src/components/layout/Header.tsx) — sticky `h-14` bar, desktop `lg:flex` nav, responsive `w-[88%] max-w-sm` mobile drawer.
- [Footer.tsx](src/components/layout/Footer.tsx) — `grid-cols-2 sm:grid-cols-3` link columns and stacked-to-row legal/payment bars.
- [Layout.tsx](src/components/layout/Layout.tsx) — clean flex-col shell.
- [BenefitsStrip.tsx](src/components/home/BenefitsStrip.tsx) — `sm:grid-cols-2 lg:grid-cols-4`.
- [CategorySection.tsx](src/components/home/CategorySection.tsx) — horizontal snap scroll with negative mobile bleed (`-mx-4 px-4`).
- [FeatureTabs.tsx](src/components/home/FeatureTabs.tsx) — clean stack-to-grid with `aspect-[4/3]` media container.
- [ReviewsSection.tsx](src/components/home/ReviewsSection.tsx) — responsive snap-scroll cards with wrapping author footer.
- [CommunityGrid.tsx](src/components/home/CommunityGrid.tsx) — `grid-cols-2 sm:grid-cols-3 lg:grid-cols-6` with `aspect-square`.
- [ProductGallery.tsx](src/components/product/ProductGallery.tsx) & [ProductDetail.tsx](src/pages/ProductDetail.tsx) (gallery & variant color buttons) — `grid-cols-1 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]`, `min-w-0`, internal thumbnail scroll, `flex-wrap` color buttons.
- [ProductCard.tsx](src/components/product/ProductCard.tsx) — clean `aspect-[4/3]`, `line-clamp-*`, and 2-button grid.
- [ReviewsSummary.tsx](src/components/product/ReviewsSummary.tsx) — `min-w-0` scrollable review cards.
- [ProductReviews.tsx](src/components/product/ProductReviews.tsx) — responsive `lg:grid-cols-[320px_1fr]`.
- [AdminPayments.tsx](src/components/admin/AdminPayments.tsx), [AdminOrders.tsx](src/components/admin/AdminOrders.tsx), [Warranty.tsx](src/pages/Warranty.tsx) — tables properly wrapped in `overflow-x-auto`.
- [About.tsx](src/pages/About.tsx), [Contact.tsx](src/pages/Contact.tsx), [ServiceBookingForm.tsx](src/components/maintenance/ServiceBookingForm.tsx), [PasswordPanel.tsx](src/components/account/PasswordPanel.tsx), [ProfilePanel.tsx](src/components/account/ProfilePanel.tsx), [NotificationsPanel.tsx](src/components/account/NotificationsPanel.tsx), [AdminBankSettings.tsx](src/components/admin/AdminBankSettings.tsx), [Pager.tsx](src/components/ui/Pager.tsx), [StatusBadge.tsx](src/components/ui/StatusBadge.tsx) — clean responsive stacking and wrapping.
