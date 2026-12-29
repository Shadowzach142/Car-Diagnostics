# VELO X / COTELCO Fleet Management — `rysh-login-page` Changelog

**Date:** December 28, 2026  
**Branch:** `rysh-login-page` (compared against `origin/main`)  
**Scope:** **Frontend Login UI, client-side session/role routing, and static showcase links ONLY.** No backend authentication APIs, JWT endpoints, or MS SQL Server database schemas were added or modified.

---

## 1. Minimal Bento Login Page (Default App Entry Point)

**Files:** `src/components/LoginPage.jsx`, `src/App.jsx`, `src/index.css`

- **Default Entry View (`App.jsx`):** `AppContent` checks `isAuthenticated` from `useFleet()`. When no active session is present, the app renders `<LoginPage />` as the default entry screen for daily users (`DIRECTOR`, `MECHANIC`, `DRIVER`) rather than routing through the long public showcase page.
- **Distraction-Free Soft Bento Card (`LoginPage.jsx`):**
  - Full-viewport centered layout on the shared neutral canvas supporting Light, Dark, and System modes.
  - **Top-Right Utility Header:** Includes the `Platform Overview ↗` pill link (`/landing/index.html`) and a floating `Light` / `Dark` / `System` theme switcher popover (`Sun`, `Moon`, `Monitor` icons with active checkmark) synced to `settings.themeMode` via `setThemeMode`.
  - **Brand Header:** Displays the **VELO X** wordmark + SVG emblem, `Sign in to VELO X` heading, and `COTELCO Fleet & Generator Operations` subtitle.
  - **Sign-In Form:**
    - `Employee ID or Email` input (`#login-identifier`, placeholder `e.g. EMP-2018-042 or name@cotelco.ph`).
    - `Password` input (`#login-password`) with an inline show/hide visibility toggle (`Eye` / `EyeOff`).
    - `Remember me` checkbox (checked by default) paired with an expandable `Need access?` helper note explaining demo provisioning.
    - Client-side required-field validation with inline error banner and full-width `Sign In` pill button.
  - **Quick-Preview Role Buttons:** Separated by an `Or quick-preview as` divider with 3 compact tonal pills (`Director`, `Mechanic`, `Driver`) for one-click frontend testing across all 3 role views.
  - **Quiet Centered Footer:** Displays `VELO X • Powering Cotabato` alongside a secondary `About VELO X ↗` link to `/landing/index.html`.

---

## 2. Client-Side Session & Sign-Out Flow

**Files:** `src/context/FleetContext.jsx`, `src/components/TopBar.jsx`, `src/App.jsx`

- **Session Storage Key:** Persisted under `STORAGE_KEYS.AUTH_SESSION = 'flt_auth_session_react_v1'`.
- **Persistence Behavior (`FleetContext.jsx`):**
  - On initialization, `authSession` reads from `localStorage` first and falls back to `sessionStorage`.
  - `login({ identifier, role, remember })` validates the role (`DIRECTOR`, `MECHANIC`, or `DRIVER`), updates `settings.currentRole`, resets `activeTab` to `'dashboard'`, writes `{ authenticated: true, identifier, role, signedInAt }` to `localStorage` when `Remember me` is checked (or `sessionStorage` when unchecked), and logs a `User Signed In` (`SECURITY_AUTH`) audit entry.
  - `logout()` closes any open modal (`setModalType(null)`), clears `authSession` from both `localStorage` and `sessionStorage`, logs a `User Signed Out` (`SECURITY_AUTH`) audit entry, and returns the user cleanly to `<LoginPage />`.
- **Topbar Sign-Out Action (`TopBar.jsx`):**
  - Added a `Sign out` button (`LogOut` icon) inside the Topbar user profile dropdown footer actions (above `Reset demo data`) that closes the menu and invokes `logout()`.

---

## 3. Two-Way Navigation Loop (Login Page ↔ Public Showcase)

**Files:** `src/components/LoginPage.jsx`, `landing/index.html`, `landing/app.js`

- **Login Page → Public Showcase (`LoginPage.jsx`):**
  - Both the top-right `Platform Overview ↗` pill and the footer `About VELO X ↗` link navigate directly to `SHOWCASE_URL = '/landing/index.html'`, where visitors can browse the product overview, interactive tour, roles, and architecture.
- **Public Showcase → Login Page (`landing/index.html`, `landing/app.js`):**
  - Updated the navbar `Launch Workspace` button (`href="/" data-launch-workspace`) and the bottom CTA section's primary `Launch Workspace` button (`href="/" data-launch-workspace`, keeping `Explore Interactive Tour` as the secondary button) so both redirect directly to the app's Login Page instead of scrolling to `#cta`.
  - Added environment-aware `[data-launch-workspace]` URL resolution in `landing/app.js`:
    - `file://` protocol → `../index.html`
    - Standalone landing preview (`:4174`) → `${protocol}//${hostname}:5173/`
    - Vite dev / standard web deployment (`/landing/index.html`) → `/`

### Verified Navigation Loop
`Public Showcase (landing/index.html)` → `Launch Workspace` → `LoginPage` → `Sign In / Quick-Preview Role` → `VELO X Workspace` → `TopBar Profile Menu → Sign out` → `LoginPage` (and `Platform Overview` / `About VELO X` → `Public Showcase`).

---

## Summary of Login & Showcase Files Changed

- **Added:** `src/components/LoginPage.jsx`
- **Modified:** `src/App.jsx`, `src/context/FleetContext.jsx`, `src/components/TopBar.jsx`, `src/index.css`, `landing/index.html`, `landing/app.js`
- **Scope Note:** All changes are frontend UI, client-side session/role routing, and static showcase navigation links only; no backend authentication endpoints or database schemas were modified.
