---
name: EventHub — Boutique Box Office
colors:
  background: '#FAF8F5'
  on-background: '#1F1D1A'
  surface: '#FAF8F5'
  surface-dim: '#EAE4DB'
  surface-bright: '#FAF8F5'
  surface-container-lowest: '#FAF8F5'
  surface-container-low: '#FAF8F5'
  surface-container: '#F2EFE9'
  surface-container-high: '#EAE4DB'
  surface-container-highest: '#E2DDD5'
  on-surface: '#1F1D1A'
  on-surface-variant: '#6E685F'
  outline: '#6E685F'
  outline-variant: '#E2DDD5'
  primary: '#C85A32'
  on-primary: '#FFFFFF'
  primary-container: '#A84724'
  on-primary-container: '#FFFFFF'
  secondary: '#465E54'
  on-secondary: '#FFFFFF'
  secondary-container: '#F2EFE9'
  on-secondary-container: '#1F1D1A'
  tertiary: '#945D14'
  on-tertiary: '#FFFFFF'
  error: '#B43C2E'
  on-error: '#FFFFFF'
  error-container: '#F2EFE9'
  on-error-container: '#8A261B'
typography:
  display-lg:
    fontFamily: Fraunces
    fontSize: 36px
    fontWeight: '700'
    lineHeight: 44px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Fraunces
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.02em
  card-title:
    fontFamily: Fraunces
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.02em
  body-base:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: '0'
  body-bold:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: '0'
  label-caps:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.5rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
---

# Design System: EventHub — Boutique Box Office

## 1. Visual Theme & Atmosphere

EventHub embodies a warm, tactile **Editorial Boutique Box-Office** aesthetic crafted for live culture—concerts, literary theatre, engineering summits, and championship fixtures. Moving deliberately away from stark pure-white templates or cold tech-dark dashboards, the interface rests on sunlit **Warm Alabaster** (`#FAF8F5`) paper-like canvases and **Soft Warm Stone** (`#F2EFE9`) ticket-stub surfaces framed by subtle hairline borders (`#E2DDD5`).

Generous editorial whitespace (`24px`–`32px` gutters), soft diffused ambient shadows (`0 4px 20px rgba(31, 29, 26, 0.06)`), and subtle dashed ticket-stub perforations evoke printed theatre programmes and physical box-office passes. **Warm Terracotta** (`#C85A32`) anchors every primary booking CTA, active navigation state, and selected seat indicator, warming further to **Deep Terracotta** (`#A84724`) on interaction while preserving crisp WCAG AA contrast throughout.

## 2. Color Palette & Roles

### Primary Foundation
- **Warm Alabaster (`#FAF8F5`)** — Main page canvas, input interiors, and recessed secondary controls.
- **Soft Warm Stone (`#F2EFE9`)** — Event cards, booking ticket stubs, modals, filter trays, and admin table containers.
- **Sandstone Hairline (`#E2DDD5`)** — Subtle `1px` borders around cards, modals, inputs, and secondary buttons (`#D6CFC3` for dashed ticket-stub perforations).

### Accent & Interactive
- **Warm Terracotta (`#C85A32`)** — Primary CTAs (`Book Now`, `Confirm Booking`, `Sign In`), active navigation tabs, active seat-count pills, and featured category icons.
- **Deep Terracotta (`#A84724`)** — Hover and active-press state for primary terracotta buttons and highlighted total amounts.
- **Pure White (`#FFFFFF`)** — High-contrast text and icons placed directly on `#C85A32` / `#A84724` accent surfaces.

### Typography & Text Hierarchy
- **Deep Charcoal (`#1F1D1A`)** — Primary headings, event titles, admission prices, form labels, and active secondary button copy.
- **Muted Warm Gray (`#6E685F`)** — Venue metadata, event dates, booking timestamps, input placeholders, and uppercase section captions.

### Functional States
- **Forest Moss (`#2E6648` / text `#1F4A33`)** — Available seat badges, confirmed booking pills, and positive confirmation banners.
- **Warm Ochre (`#945D14` / text `#6B420A`)** — Low-seat scarcity alerts (`Only N left`) and theatre category tags.
- **Sage Slate (`#465E54` / text `#2E4039`)** — Conference category accents and top gradient bars.
- **Garnet Clay (`#B43C2E` / text `#8A261B`)** — Sold-out status badges, cancelled ticket pills, destructive delete/cancel actions, and validation alerts.

## 3. Typography Rules

### Hierarchy & Weights
- **Display & Headings (`Fraunces`)**: Expressive editorial serif (`600`–`700` weight, `0em` tracking, `"WONK" 0, "SOFT" 0`, ligatures disabled for crisp `&` glyph separation) used for hero titles (`36px`), modal and section headings (`24px`), card event titles (`20px`), and total booking amounts.
- **Humanist UI & Metadata (`Plus Jakarta Sans`)**: Crisp humanist sans-serif (`400`–`700` weight) used for schedules, venue addresses, seat availability counters, ticket pricing, filter inputs, and navigation links.
- **Event Codes (`monospace`)**: Compact tabular monospaced tags (`CON-2026-01`) inside `#FAF8F5` pills for instant scanning.

### Spacing Principles
- Neutral `0em` tracking with disabled swash/wonk alternates on `Fraunces` headlines gives event titles printed-programme authority without overlapping ampersands (`&`), while `1.45`–`1.5` line heights on `Plus Jakarta Sans` keep dates, seat counts, and prices effortless to scan.

## 4. Component Stylings

### Buttons
- **Primary CTA**: `#C85A32` background, `#FFFFFF` text, `8px` (`0.5rem`) corner radius, `10px 16px`–`20px` padding, subtle terracotta shadow, transitioning smoothly (`150ms`) to `#A84724` on hover.
- **Secondary / Inactive Filters**: `#F2EFE9` or `#FAF8F5` background with `1px solid #E2DDD5` border and `#1F1D1A` text, warming to `#EAE4DB` with `#A84724` text on hover.
- **Disabled (`Sold Out` / `Started`)**: `#E8E3DA` fill, `#E2DDD5` border, `#6E685F` muted text, `cursor-not-allowed`.

### Cards & Ticket Stubs
- **Event Cards & Booking Tickets**: `#F2EFE9` surface, `1px solid #E2DDD5`, `12px` (`0.75rem`) corner radius, soft diffused shadow `0 4px 20px rgba(31, 29, 26, 0.06)`, topped by a `6px` category-toned accent strip and divided internally by `1px dashed #D6CFC3` ticket-stub perforations.
- **Modals**: `#F2EFE9` surface with `12px` radius over a `#1F1D1A/55` backdrop blur, featuring a `#FAF8F5` summary inset and a dashed `#C85A32/45` total amount box.

### Navigation
- Sticky top bar (`#FAF8F5/95` with backdrop blur) and `1px` `#E2DDD5` bottom border. Active route uses solid `#C85A32` pill-button (`8px` radius, `#FFFFFF` text); inactive routes use `#1F1D1A` text with subtle `#EAE4DB` hover wash.

### Inputs & Forms
- `#FAF8F5` background inside `#F2EFE9` cards/modals, `1px solid #E2DDD5`, `8px` corner radius, `#1F1D1A` text, `#6E685F/75` placeholders, and crisp `#C85A32` border + ring on focus.

### Iconography & Venue Seat Map
- Consistent **`1.75px`-stroke rounded outline** icons (`lucide-react`: `Ticket`, `Calendar`, `Clock`, `MapPin`, `Armchair`, `Music`, `Mic`, `Trophy`, `Theater`, `SlidersHorizontal`, `ShieldCheck`).
- Category icons sit inside `28px` circular badges (`#FAF8F5` background, `#C85A32/25` border, `#C85A32` stroke) beside each category pill.
- **Interactive Venue Seat Map**: Curved `"STAGE / PERFORMANCE AREA"` arc header above a 6×8 (`Rows A–F`, 8 seats per row with center aisle) clickable grid using `1.75px`-stroke `Armchair` icons:
  - **Available**: Forest green outline (`#2E6F40`) on `#FAF8F5`
  - **Selected**: Warm terracotta (`#C85A32`) with `#C85A32/15` fill and selected seat pills
  - **Reserved**: Muted warm gray (`#A8A29E`) on `#EAE4DB/70`, disabled (`cursor-not-allowed`)

## 5. Layout Principles

### Grid & Structure
- **Container Max-Width**: `1280px` (`max-w-7xl`) for the programme dashboard and admin table; `1024px` (`max-w-5xl`) for My Bookings.
- **Event Grid**: 1 column on mobile, 2 columns at `md` (`768px`), 3 columns at `lg` (`1024px`) with `24px` (`gap-6`) gutters.

### Whitespace Strategy
- Built on a `4px` base unit (`8px` / `16px` / `24px` / `32px` scale). Page sections maintain `24px` vertical rhythm (`space-y-6`) and `20px`–`32px` interior card/hero padding.

### Alignment & Visual Balance
- Left-aligned editorial titles and metadata paired with right-aligned ticket prices and primary `Book Now` actions; booking rows place event identity on the left and the ticket-stub summary (`tickets`, `totalPrice`, `Cancel`) on the right beyond a vertical dashed perforation.

### Responsive Behavior & Touch
- Mobile-first stacked layouts expand horizontally at `sm:` (`640px`), `md:` (`768px`), and `lg:` (`1024px`). Interactive controls preserve `36px`–`42px` minimum heights for comfortable touch and pointer targeting.

## 6. Design System Notes for Stitch Generation

### Language to Use
- *"Warm editorial boutique box-office aesthetic on sunlit alabaster (`#FAF8F5`) and soft stone (`#F2EFE9`) paper surfaces"*
- *"Expressive editorial serif headlines (`Fraunces`) paired with crisp humanist sans-serif metadata (`Plus Jakarta Sans`)"*
- *"Tactile ticket-stub cards with `12px` rounded corners, diffused warm shadows, subtle dashed perforations, and `8px` terracotta (`#C85A32`) buttons"*
- *"Consistent `1.75px`-stroke rounded outline iconography with soft circular category badges"*

### Color References
- Warm Alabaster Canvas (`#FAF8F5`)
- Soft Warm Stone Card Surface (`#F2EFE9`)
- Sandstone Border (`#E2DDD5`) & Dashed Stub Divider (`#D6CFC3`)
- Deep Charcoal Ink (`#1F1D1A`) & Muted Warm Gray (`#6E685F`)
- Warm Terracotta Primary CTA (`#C85A32`) & Deep Terracotta Hover (`#A84724`)

### Component Prompts
- **Event Ticket Card**: *"Create a boutique box-office event card on a `#F2EFE9` surface with a `1px solid #E2DDD5` border, `12px` radius, and soft diffused shadow. Include a circular category icon badge (`1.75px` outline stroke in `#C85A32`), `Fraunces` bold title in `#1F1D1A`, venue/date/seat rows in `#6E685F`, a horizontal dashed ticket-stub divider, and a `#C85A32` `Book Now` button (`8px` radius, `#FFFFFF` text)."*
- **Checkout / Seat Modal**: *"Design a `#F2EFE9` ticket checkout modal (`12px` radius) with a `#FAF8F5` pricing inset, `1.75px`-stroke armchair seat legend (`#2E6648` available, `#C85A32` selected), terracotta quick-select seat count pills, a dashed total-amount banner, and a `#C85A32` `Confirm Booking` CTA."*

### Incremental Iteration
- Preserve `#FAF8F5` background and `#F2EFE9` card contrast across all routes (`/login`, `/`, `/bookings`, `/admin`) and maintain `1.75px` rounded outline strokes on every icon.
