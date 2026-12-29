# VELO X / COTELCO Fleet Management — `rysh-UI` Changelog

**Date:** December 28, 2026  
**Branch:** `rysh-UI` (compared against `origin/main`)  
**Scope:** **Frontend UI/UX, responsive mobile styling (`< 768px`), Light/Dark theming, and client-side role scoping ONLY.** No Express.js backend endpoints, API contracts, or MS SQL Server database schemas were added or modified.

---

## 1. Global Design System & Light / Dark / System Theme Switcher

**Files:** `src/index.css`, `index.html`, `src/components/TopBar.jsx`, `src/context/FleetContext.jsx`, `src/App.jsx`

- **Soft Bento & Floating-Pill Visual System:** Replaced heavy borders, drop shadows, and bright neon accents with an airy neutral canvas (`#F3F4F6` light / `#09090B` dark), borderless `20px`–`24px` Bento cards (`#FFFFFF` / `#18181B`), tonal nested sub-tiles (`#F6F7F9` / `#27272A`), high-contrast pill primary CTAs (`--cta-bg` / `--cta-text`), borderless soft-tinted status dot pills, `tabular-nums` alignment on metrics/dates/plates, and custom `<select>` chevrons with proper right padding.
- **Light / Dark / System Theme Switcher:** Replaced the TopBar contrast toggle with a floating popover menu (`Light`, `Dark`, `System`) backed by `localStorage` persistence and live `prefers-color-scheme` listening.
- **TopBar Date & Time & App Shell Breathing Room:** Moved the live date/time display cleanly into `TopBar.jsx` and balanced outer padding around the sidebar, header, and main workspace.
- **Dark Mode Semantic Token Cleanup:** Eliminated hardcoded light-mode hex leaks across Calendar chips/agenda (`src/index.css`, `BookingsCalendar.jsx`), `MechanicProfile.jsx`, `DriverDashboard.jsx`, `OngoingHealth.jsx`, `ReceiptVoucherModal.jsx`, `PersonnelPickerModal.jsx`, `DateRangeCalendarModal.jsx`, `VehicleAccessModal.jsx`, `EmployeeAccessModal.jsx`, `DriverDetailModal.jsx`, `AddLedgerModal.jsx`, and `LogTripModal.jsx`.

---

## 2. Operations Director UI & Mobile Polish (`< 768px`)

**Files:** `src/components/Dashboard.jsx`, `src/components/VehicleProfiling.jsx`, `src/components/modals/VehicleDetailModal.jsx`, `src/components/modals/AddVehicleModal.jsx`, `src/components/DriverRoster.jsx`, `src/components/modals/DriverDetailModal.jsx`, `src/components/modals/EmployeeAccessModal.jsx`, `src/components/modals/VehicleAccessModal.jsx`, `src/components/EditablesConfig.jsx`, `src/index.css`

- **Dashboard (`Dashboard.jsx`):**
  - Removed the redundant sub-header row; locked the segmented tab bar (`Alerts & Health` | `In Maintenance` | `Doc & License Expiry`) directly below the title/subtitle so it never shifts position across tabs.
  - Standardized 3-column desktop rows, removed inline `Profile` buttons in favor of clickable rows (with `e.stopPropagation()` on action buttons), wired `Renew Document` directly to the Vehicle Profile paperwork renewal view, and rebalanced the `Availability & health` donut card to eliminate dead vertical space.
  - On mobile (`< 768px`), tightened KPI cards into a 2x2 Bento grid (`40×40px` tinted icon left, bold `tabular-nums` value over truncated `11px` label right) and converted alert items into separated, collapsible mobile cards.
- **Car Profiling & Vehicle Profile Modal (`VehicleProfiling.jsx`, `VehicleDetailModal.jsx`, `AddVehicleModal.jsx`):**
  - Compacted vehicle cards with side-by-side `Station` / `Spec / Type` and side-by-side `Insurance` / `LTO Reg` pills, plus a stacked mobile card layout for list view (`< 768px`).
  - Refined `VehicleDetailModal.jsx` with a compact mobile header, single-line horizontally scrollable tab pill strip, 2-column spec tiles, 2-row Driver History cards, and an interactive `Authorized: X Personnel` button.
  - Structured `AddVehicleModal.jsx` into numbered Bento sections and aligned the Vehicle Photo thumbnail side-by-side with its upload/remove controls.
- **Employees & Access Modals (`DriverRoster.jsx`, `DriverDetailModal.jsx`, `EmployeeAccessModal.jsx`, `VehicleAccessModal.jsx`):**
  - Arranged the 3 filter dropdowns in a single 3-column mobile grid, compacted Department cards into horizontal rows, streamlined mobile Employee cards, and converted the desktop table into stacked mobile cards on `< 768px`.
  - Standardized `DriverDetailModal.jsx`, `EmployeeAccessModal.jsx`, and `VehicleAccessModal.jsx` on mobile with clean `1rem` outer margins, `max-w-[420px]`, `24px` corners, 2-column `Station`/`Contact Phone` tiles, and semantic license status cards.
- **Editables (`EditablesConfig.jsx`):** Converted wrapping category filter pills into a single-line horizontally scrollable strip on mobile.

---

## 3. Maintenance, Vehicle Health, Reports & Archive

**Files:** `src/components/MaintenanceHub.jsx`, `src/components/OngoingHealth.jsx`, `src/components/RepairArchive.jsx`, `src/components/ArchiveHub.jsx`, `src/index.css`

- **Maintenance (`MaintenanceHub.jsx`):**
  - Made all Kanban cards (`For Maintenance`, `Under Maintenance`, `Done`) collapsible by default (thumbnail, plate/code, task title, schedule pill, and chevron; expanding on click reveals category, mechanic, checklist progress bar, and actions).
  - On mobile (`< 768px`), hid the redundant `Maintenance Workflow` heading and placed `All branches` and `+ Add Task` (`+ Add to For Maintenance` on desktop) on one clean horizontal row.
- **Vehicle Health (`OngoingHealth.jsx`):**
  - Combined `All branches`, `All diagnostics`, and `+ Add Cars` onto a single mobile control row.
  - Added separated collapsible mobile Vehicle Health cards (`< 768px`) showing thumbnail, Plate/Code, status pill, and primary diagnostic snippet collapsed, and full diagnostic progress sub-tiles + actions on tap (preserving the desktop card grid on `>= 769px`).
- **Reports (`RepairArchive.jsx`):**
  - Removed the duplicate `View Previous Months ->` button so a single sleek `Archive ->` pill lives on the right side of the period bar, and simplified the empty-state message.
  - Organized mobile controls into 3 balanced rows (`All vehicles` / `All branches`, `Export CSV` / `+ Add Report`, and `December 2026 · N` paired with `Archive ->`), and converted the non-empty desktop `<table>` into stacked mobile cards on `< 768px`.
- **Archive (`ArchiveHub.jsx`):**
  - Replaced horizontally scrolling category tabs on mobile (`< 768px`) with a full-width Bento category dropdown selector button + popover list (keeping desktop segmented tabs untouched).
  - Placed `All vehicles` and `All branches` side-by-side, replaced the full-width `Months N` row with a slim `MONTHS · N` section label, and converted all 5 monthly archive tables (`Reports`, `Maintenance`, `Drivers`, `Paperwork`, `Trip Logs`) into stacked mobile cards on `< 768px`.

---

## 4. Calendar Redesign & Mechanic Tickets Workflow

**Files:** `src/components/BookingsCalendar.jsx`, `src/context/FleetContext.jsx`, `src/data/fleetData.js`, `src/index.css`

- **Mechanic Tickets Panel & Scheduling Sync:**
  - Added a persistent right-hand `Mechanic Tickets` Bento sidebar on desktop (`Pending` | `Scheduled` tabs) and a mobile `Tickets` toggle button + slide-over drawer (`< 768px`).
  - Implemented click-to-schedule modal and desktop drag-and-drop onto Month/Week/Day cells, syncing across state automatically: moves the ticket to `Scheduled`, adds the Maintenance event to the Calendar, and creates a corresponding card in `Maintenance > For Maintenance`.
  - Moved the desktop Month view `Selected Date Agenda` + `All Scheduled Dates` panel cleanly below the calendar grid in a 2-column layout.
- **Mobile Calendar Views (`< 768px`):**
  - Added a mobile-only `3-Day` view (`Day | 3-Day | Week | Month`, automatically falling back on desktop resize), slim Google Calendar-style time gutter (`8 AM`, `9 AM`), full 7-day fit on Month & Week views, collapsible Day view event cards, non-scrolling mobile header (`+ Schedule` on mobile / `+ Add Schedule` on desktop), and a clean bottom legend + `Expiry Only` strip.

---

## 5. Authorized Driver UI (`DRIVER` Role)

**Files:** `src/components/DriverDashboard.jsx`, `src/components/DriverVehicles.jsx`, `src/components/DriverTrips.jsx`, `src/components/DriverProfile.jsx`, `src/components/BookingsCalendar.jsx`, `src/index.css`

- **Driver Dashboard (`DriverDashboard.jsx`):** Switched KPI stats to the shared 2x2 Bento mobile grid and converted `My vehicles` into separated collapsible mobile cards (preserving desktop rows and top `Repeat last trip` / `Log a Trip` actions).
- **Driver Car Profiling (`DriverVehicles.jsx`):** Added a slim mobile header summary and separated collapsible cleared-vehicle cards (`< 768px`) with 2-column `Odometer`/`Station`, side-by-side `Insurance`/`LTO Reg` pills, next schedule snippet, and `Log trip` / `Calendar` actions (desktop grid preserved).
- **Driver Reports / Trip Logs (`DriverTrips.jsx`):** Condensed 6 stacked mobile control rows into 2 compact rows (`All my vehicles` + `Dec 2026 | All`, combined `N trips · N km` stat pill + `CSV` + `Log a Trip`), and converted the desktop `<table>` into clean mobile trip cards with non-clipping route and round-trip (`⇄`) indicators.
- **Driver My Profile (`DriverProfile.jsx`):** Redesigned with a balanced header (rounded-2xl avatar, un-crushed Name/Role/Employee ID pill, horizontal Department & Station metadata, compact `Edit` / `Edit contact` action), grouped slim `Mobile`/`Email` rows, 2-column trip stat tiles, and a 2-column Driver's License Bento grid.
- **Strict Driver Calendar Scoping (`BookingsCalendar.jsx`):** Scoped all calendar views, day cell dots, expiry highlights, Selected Date Agenda, and All Scheduled Dates to show only the logged-in driver's own dispatches, their assigned vehicle's maintenance and expiry dates, and their own driver's license expiry (hiding unrelated vehicles, other drivers' dispatches/licenses, and Mechanic Tickets).

---

## 6. Assigned Mechanic UI (`MECHANIC` Role)

**Files:** `src/components/Dashboard.jsx`, `src/components/MechanicProfile.jsx`, `src/components/BookingsCalendar.jsx`, `src/index.css`

- **Mechanic Dashboard (`Dashboard.jsx`):** Aligned the 4-panel Mechanic Dashboard (`Maintenance Queue`, `Upcoming Schedules`, `Vehicle Health`, `Done & Recent Reports`) with the 2x2 Bento KPI grid and separated collapsible mobile cards (`< 768px`), cleaning up hardcoded hex colors.
- **Mechanic My Profile (`MechanicProfile.jsx`):** Mirrored the Authorized Driver **My Profile** layout 1:1 (`.page` container, balanced header, grouped `Mobile`/`Email` rows, 2-column workload & calendar/reports tiles, 2-column Driver's License Bento grid with semantic Light/Dark tokens, and mobile-safe `Overview & This Month` + `My Archive` rows).
- **Strict Mechanic Calendar Scoping (`BookingsCalendar.jsx`):** Derived `mechAssignedVehicles` from vehicles linked to the logged-in mechanic (via vehicle assignment, work orders, bookings, or mechanic tickets) and strictly scoped all calendar views, expiry indicators, agenda lists, and the Mechanic Tickets panel to those assigned vehicles plus the mechanic's own personal driver's license expiry.

---

## 7. Mobile Overlay Back-Button Handling & Standardized Modals

**Files:** `src/hooks/useModalBackHandler.js`, `src/App.jsx`, `src/components/common/PersonnelPickerModal.jsx`, `src/components/common/DateRangeCalendarModal.jsx`, `src/components/modals/AddDriverModal.jsx`, `src/components/modals/AddLedgerModal.jsx`, `src/components/modals/LogTripModal.jsx`, `src/components/modals/BookingDetailModal.jsx`, `src/components/modals/BookingModal.jsx`, `src/components/modals/CompleteWorkOrderModal.jsx`, `src/components/modals/NewWorkOrderModal.jsx`, `src/components/modals/ReassignModal.jsx`, `src/components/modals/ReassignDriverModal.jsx`, `src/components/modals/ReceiptVoucherModal.jsx`

- **Hardware / Browser Back Button Support (`useModalBackHandler.js`):** Added a reusable LIFO history-stack hook wired into global modals (`App.jsx`), local component modals/drawers, and the mobile navigation sidebar so pressing Back on mobile closes the topmost open overlay cleanly before navigating the background view.
- **Unified `.mobile-form-modal` Framing:** Applied consistent mobile sizing (`1rem` outer margin, `max-w-[420px]`, `24px` corners, sticky header/footer, and `12px` semantic inputs) across all remaining form modals and stacked pickers (`PersonnelPickerModal`, `DateRangeCalendarModal`).

---

## Summary of Modified Files (`rysh-UI` vs `origin/main`)

39 frontend files modified (`src/index.css`, `index.html`, `src/App.jsx`, `src/context/FleetContext.jsx`, `src/data/fleetData.js`, `src/hooks/useModalBackHandler.js`, 15 page/layout components, 3 common pickers, and 15 modals). All changes are strictly client-side UI/UX, responsive styling, and frontend role scoping—no backend endpoints or database schemas were modified.
