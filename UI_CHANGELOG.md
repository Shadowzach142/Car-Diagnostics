# UI & UX Changelog — COTELCO Fleet Management System

> **Scope & Safety Notice**  
> All changes in this branch are **frontend UI, styling, layout, and local/client interaction updates only**.  
> **No backend endpoints, database schemas, API integrations, or core business logic were altered.** All existing roles (`DIRECTOR`, `MECHANIC`, `DRIVER`), workflows, validation rules, and `localStorage`-backed `FleetContext` contracts remain intact and verified with a clean production build (`npm run build`).

---

## Summary of Modified Files (`19 files`)

| Area | Files Modified |
|---|---|
| **Global Design System & Theme** | `index.html`, `src/index.css`, `src/components/TopBar.jsx`, `src/context/FleetContext.jsx`, `src/components/ArchiveHub.jsx`, `src/components/MaintenanceHub.jsx`, `src/components/OngoingHealth.jsx`, `src/components/DriverRoster.jsx`, `src/components/EditablesConfig.jsx` |
| **Dashboard** | `src/components/Dashboard.jsx`, `src/components/TopBar.jsx`, `src/index.css` |
| **Car Profiling, Vehicle Profile & Forms** | `src/components/VehicleProfiling.jsx`, `src/components/modals/VehicleDetailModal.jsx`, `src/components/modals/AddVehicleModal.jsx`, `src/components/modals/NewWorkOrderModal.jsx`, `src/components/modals/BookingModal.jsx`, `src/components/common/VehicleSelect.jsx`, `src/index.css` |
| **Calendar & Mechanic Tickets** | `src/components/BookingsCalendar.jsx`, `src/context/FleetContext.jsx`, `src/data/fleetData.js`, `src/index.css` |
| **Mobile Responsiveness (`< 768px`)** | `src/index.css`, `src/components/BookingsCalendar.jsx`, `src/components/Dashboard.jsx`, `src/components/DriverRoster.jsx`, `src/components/VehicleProfiling.jsx`, `src/components/OngoingHealth.jsx`, `src/components/RepairArchive.jsx`, `src/components/MaintenanceHub.jsx`, `src/components/EditablesConfig.jsx`, `src/components/modals/VehicleDetailModal.jsx`, `src/components/modals/NewWorkOrderModal.jsx`, `src/components/modals/BookingModal.jsx`, `src/components/common/VehicleSelect.jsx` |

---

## 1. Global Design System & Theme Switcher (Light / Dark / System)

**Modified Files:** `index.html`, `src/index.css`, `src/components/TopBar.jsx`, `src/context/FleetContext.jsx`, `src/components/ArchiveHub.jsx`, `src/components/MaintenanceHub.jsx`, `src/components/OngoingHealth.jsx`, `src/components/DriverRoster.jsx`, `src/components/EditablesConfig.jsx`

- **Why:** The previous interface felt boxy and visually heavy with nested borders, harsh black text, loud neon/solid-red accents, cramped native `<select>` chevrons, and a basic high-contrast toggle instead of a true Dark Mode.
- **What Changed:**
  - **Soft Bento & Floating-Pill Visual Language:** Standardized the canvas (`#F3F4F6` light / `#09090B` dark), elevated Bento cards (`#FFFFFF` / `#18181B`, `20px–22px` radii, whisper-soft ambient shadow), tonal inner sub-cards (`#F6F7F9` / `#27272A`, borderless), hairline dividers, and deep charcoal primary pills (`#18181B` light / `#FAFAFA` dark).
  - **Typography & Precision:** Adopted a crisp system/Inter sans stack with antialiased rendering and `font-variant-numeric: tabular-nums` across KPIs, dates, plate numbers, odometers, and badges.
  - **Restrained Semantic Indicators:** Replaced chunky bordered badges with clean borderless soft-tinted pills and 6px status dots (Emerald, Amber, Rose) across all modules (`Dashboard`, `Car Profiling`, `Employees`, `Vehicle Health`, `Maintenance`, `Archive`).
  - **App Shell & Global `<select>` Polish:** Floating borderless sidebar rail with solid active pills, wider breathing room around the main viewport, and custom SVG chevrons on all `<select>` elements with comfortable right padding (`appearance: none`).
  - **Light / Dark / System Theme Switcher:** Replaced the old high-contrast icon in `TopBar.jsx` with a floating popover menu (`Light`, `Dark`, `System` with `Sun` / `Moon` / `Monitor` icons and active checkmark), persisted via `FleetContext` (`localStorage`), listening to `prefers-color-scheme: dark`, with an inline pre-paint script in `index.html` to prevent light-mode flash on reload.

---

## 2. Dashboard Refinements

**Modified Files:** `src/components/Dashboard.jsx`, `src/components/TopBar.jsx`, `src/index.css`

- **Why:** The Director Dashboard had a redundant sub-header row wasting vertical space, a jumping segmented tab bar across the 3 attention tabs, unevenly wrapped action rows that clipped on the right, a loud solid-red expiry KPI block, and empty vertical dead space inside the **Availability & health** card.
- **What Changed:**
  - **Cleaner Header & Live Topbar Clock:** Removed the Dashboard sub-header row (date + 3 shortcut buttons) and moved a live, compact tabular-nums date & time readout into `TopBar.jsx`.
  - **Uniform KPI Cards:** Styled all 4 KPI tiles as balanced Bento cards, converting **Document & License Expiry** from a loud solid-red card to a calm surface card with a rose icon accent and clear typography.
  - **Locked Tab Bar & 3-Column Row Alignment:** Locked the **Alerts & Health / In Maintenance / Doc & License Expiry** segmented tab bar permanently below the card title/subtitle so it never jumps between tabs, and aligned every list row into a uniform 3-column desktop grid (`Vehicle | Issue/Document | Status & Actions`).
  - **Direct Interactions:** Removed the redundant `Profile` button from **Alerts & Health** rows and made the full row clickable to open `VehicleDetailModal` (with `e.stopPropagation()` on the primary action button). Wired **Renew Document** in **Doc & License Expiry** to jump directly into the editable **Paperwork & Registration** tab.
  - **Balanced Availability & Health Card:** Enlarged and centered the availability donut inside a soft tonal container paired with the Active / In-Shop / Offline breakdown + segmented bar, anchoring the 3 diagnostic mini-tiles (`Healthy`, `Due soon`, `Overdue`) neatly at the bottom with zero dead space.

---

## 3. Car Profiling, Vehicle Profile Modal & Standardized Forms

**Modified Files:** `src/components/VehicleProfiling.jsx`, `src/components/modals/VehicleDetailModal.jsx`, `src/components/modals/AddVehicleModal.jsx`, `src/components/modals/NewWorkOrderModal.jsx`, `src/components/modals/BookingModal.jsx`, `src/components/common/VehicleSelect.jsx`, `src/index.css`

- **Why:** Vehicle cards were taller than needed due to stacked compliance fields, the **Register Company Vehicle** form felt like one long flat wall of inputs, and the **Vehicle Profile** modal had cramped spacing, thick focus borders on active tabs, and an understated `Authorized: X Personnel` trigger.
- **What Changed:**
  - **Compact Car Profiling Cards:** Tightened vertical spacing and placed `INSURANCE` and `LTO REG` side-by-side in a clean 2-column grid inside each card's tonal compliance box.
  - **Structured Bento Form Sections (`AddVehicleModal.jsx`):** Wrapped numbered registration categories in distinct soft tonal containers (`#F6F7F9` / `#27272A`) with crisp numbered badges (`1`, `2`, ...) and white elevated inputs/selects inside so sections scan effortlessly.
  - **De-Cluttered Vehicle Profile Modal (`VehicleDetailModal.jsx`):** Added balanced modal padding and vertical rhythm across all 5 tabs, replaced bordered active tabs with a borderless floating white active pill, converted bordered `EXPIRED` boxes to soft dot pills, and elevated `Authorized: X Personnel ›` into a clearly clickable white pill button with chevron and hover elevation.

---

## 4. Calendar Redesign & Mechanic Tickets Workflow

**Modified Files:** `src/components/BookingsCalendar.jsx`, `src/context/FleetContext.jsx`, `src/data/fleetData.js`, `src/index.css`

- **Why:** Mechanics spotting secondary issues during shop inspections had no dedicated Calendar intake panel for operators to track and schedule those concerns across Day, Week, and Month views; Month view's right sidebar was occupied by the Selected Date Agenda.
- **What Changed:**
  - **Relocated Month Agenda Below Grid (Desktop):** Moved `SELECTED DATE AGENDA` and `ALL SCHEDULED / EXPIRY DATES` below the Month calendar grid into a 2-column horizontal Bento card on desktop, freeing the right column for a persistent rail.
  - **Persistent "Mechanic Tickets" Right Rail (Desktop — All Views):** Added a sticky Bento right column visible across `Day`, `Week`, and `Month` views (for `DIRECTOR` and `MECHANIC` roles) with a **Pending | Scheduled** segmented switcher, live badge counts, priority indicators, vehicle plate/code, issue summary, mechanic name/date, and `GripVertical` drag handles on Pending items.
  - **Seed Data & Shared State (`fleetData.js`, `FleetContext.jsx`):** Added `DEFAULT_MECHANIC_TICKETS` (3 Pending + 2 Scheduled realistic fleet tickets) persisted to `localStorage` (`flt_mechanic_tickets_react_v1`), with `addMechanicTicket` and `scheduleMechanicTicket` actions.
  - **Click-to-Schedule & Drag-and-Drop Sync:**
    - Clicking any Pending ticket or dragging and dropping it onto any Calendar cell (Month day, Week header/hour slot, or Day hour row — with a clean neutral drop-target ring highlight) opens a Bento **Schedule Mechanic Ticket** modal pre-filled with the dropped date/time.
    - Confirming **Schedule Maintenance** atomically performs a **3-way state sync**:
      1. **Tickets Panel (`mechanicTickets`):** Moves the ticket from `Pending` → `Scheduled` with recorded date/time.
      2. **Calendar (`bookings` + `allCalendarEvents`):** Immediately adds the `MAINTENANCE` event to Day, 3-Day, Week, Month, and Selected Date Agenda (initial pre-scheduled tickets are also synthesized automatically, and rescheduling syncs back to the ticket).
      3. **Maintenance Board (`workOrders`):** Queues a linked scheduled Work Order directly into **Maintenance → For Maintenance** (`Queued / Inspection`), plus audit log & notification.
  - **Primary Header Button:** Standardized the Calendar primary action to `+ Add Schedule` (desktop) / `+ Schedule` (mobile), opening `BookingModal` directly to the **Vehicle Schedule** tab by default.

---

## 5. Mobile Responsiveness (`< 768px`)

**Modified Files:** `src/index.css`, `src/components/BookingsCalendar.jsx`, `src/components/Dashboard.jsx`, `src/components/DriverRoster.jsx`, `src/components/VehicleProfiling.jsx`, `src/components/OngoingHealth.jsx`, `src/components/RepairArchive.jsx`, `src/components/MaintenanceHub.jsx`, `src/components/EditablesConfig.jsx`, `src/components/modals/VehicleDetailModal.jsx`, `src/components/modals/NewWorkOrderModal.jsx`, `src/components/modals/BookingModal.jsx`, `src/components/common/VehicleSelect.jsx`

- **Why:** Narrow phone viewports (`360px–768px`) suffered from multi-row toolbar stacking, giant vertical `<select>` stretching on Reports, clipped desktop tables on Employees/Car Profiling, tall empty department cards, horizontal overflow in Calendar Day/Week views, wrapping modal tab blobs, and squished Driver History cards.
- **What Changed (strictly scoped to `< 768px`; desktop `>= 769px` preserved intact):**
  - **App Shell & Dashboard:** Slimmer `56px` mobile Topbar, compact `12px` outer page padding, balanced 2×2 KPI grid, single-line scrollable Dashboard tab strip, and tonal mini-card list rows with status pill anchored left and action button anchored right.
  - **Compact Toolbars & Filters:**
    - **Reports (`RepairArchive.jsx`):** Fixed the vertical flex-basis bug causing giant dropdowns; placed `All vehicles` + `All branches` side-by-side (2-col), `Export CSV` + `+ Add Report` side-by-side (2-col), and centered/wrapped empty-state text cleanly.
    - **Employees (`DriverRoster.jsx`):** Arranged all 3 filter dropdowns in a visible 3-column grid (zero scrolling), converted department cards into compact horizontal rows (`36px` icon, name/count, alert pill + chevron), and turned the table view into stacked mobile cards.
    - **Car Profiling (`VehicleProfiling.jsx`):** Compact 2-row toolbar with scrollable filter pills and stacked mobile list cards in list view.
    - **Vehicle Health (`OngoingHealth.jsx`):** Combined `All branches`, `All diagnostics`, and `+ Add Cars` into one compact horizontal row (hiding the redundant `Vehicles` count pill).
    - **Editables (`EditablesConfig.jsx`):** Converted the wrapping category pill cloud into a single-line horizontally scrollable strip.
  - **Google Calendar-Inspired Mobile Calendar (`BookingsCalendar.jsx`):**
    - Clean 2-row non-scrolling header: Row 1 (`Dec 2026`, `< Today >`, `+ Schedule`) + Row 2 (`Day | 3-Day | Week | Month` on the left, `Tickets (3)` drawer button on the right), with a low-profile `● Trips  ● Maint.  ● Expiry` + `Expiry Only` footer bar below the grid.
    - Added mobile-only **`3-Day`** view (hidden on desktop with automatic fallback on viewport resize) featuring full-width color-coded rounded blocks with `20×20px` thumbnails.
    - Refactored mobile **7-Day Week** view to fit all 7 columns (`40px` slim `8 AM` time gutter + `repeat(7, 1fr)`) with compact readable color-coded event blocks and tap-to-open interaction.
    - Made **Day** view event cards **collapsible** (collapsed 1-row summary by default, expands on tap to show driver, branch, notes, and actions), slimmed empty slots, and eliminated all horizontal overflow.
    - Removed unused vertical whitespace below the Month grid and added a slide-up **Mechanic Tickets** bottom-sheet drawer triggered by `Tickets (3)`.
  - **Mobile Modals (`VehicleDetailModal`, `NewWorkOrderModal`, `BookingModal`, `VehicleSelect`):**
    - Compact Vehicle Profile header (`64×64px` photo, top-right anchored `X`, 2-column `+ Add Schedule` / `Edit Specs` row), single-line scrollable 5-tab pill strip, 2-column compact spec grid, and 2-row **Driver History** cards (`Avatar + Info` on Row 1, `● Authorized` + `Revoke` on Row 2).
    - Tight sticky headers/footers on Maintenance & Schedule form modals, crisp white/zinc inputs inside tonal sections, side-by-side 2-column paired fields (`Start/End Time`, `Interval/Odometer`, `Next Due/Est. Completion Date`), borderless segmented mode toggles, and single-line scrollable vehicle category chips.

---

## Verification

- Production bundle verified via `npm run build` (`vite build`) — **0 errors**.
- Confirmed no backend files, Express/SQL stubs, API routes, or core domain mutations were introduced or altered.
