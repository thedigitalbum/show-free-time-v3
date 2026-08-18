# Design System & UI Architecture Specification: Show Free Time

> **Application Name:** Show Free Time  
> **Source of Truth:** Current codebase (`src/`, `public/`, `server.ts`, `index.html`)  
> **Classification Standard:** Confirmed (Code-backed), Observed (UI-rendered), Inferred (Architectural pattern).

---

## 1. Design Overview

### Visual Identity & Philosophy
* **Core Purpose:** Instantly answer *"When am I free today/tomorrow?"* across one or multiple combined calendars in the cleanest, least cluttered way possible.
* **Design Archetype:** Modern minimalist utility blending **Material Design 3 (M3) tonal palettes** (deep purple, soft lavender, neutral container grays) with atmospheric **ambient glassmorphism / nebula backdrops**.
* **Visual Hierarchy:**
  1. **Primary Focus:** The central Hero Free Time card (`FreeTimeDisplay`) displaying large, high-legibility time slots or clear state labels (`Free All Day 😊`, `No Free Time 🙁`, `Fetching Calendar Data`).
  2. **Temporal Context:** The 3-slot Day Selector Strip (`DaySelectorStrip`) with the active date centered, elevated, and highlighted.
  3. **Visual Confirmation:** The Daily Timeline bar (`TimelineVisualizer`) displaying green gradient free blocks against monitored bounds and a live time needle.
  4. **Primary Actions:** Bottom rounded pill navigation (`Today`, `Next Day`).
  5. **Header Controls:** Real-time ticking date/clock with minimalist icon buttons (`Refresh`, `Settings`).
* **Density:** Balanced to spacious. Optimized for single-handed mobile usage with comfortable 44px+ touch targets and centered max-width constraint (`max-w-xl` / `max-w-md`).
* **Tone:** Calming, focused, distraction-free, and legible in high-contrast light and warm eye-safe dark themes.

### Design Principles
1. **Zero Clutter:** Replace overwhelming multi-hour calendar grids with pure calculated free-time intervals.
2. **Instant Glanceability:** The most critical data (when you are free next) uses display-scale typography visible from arm's length.
3. **Continuous Temporal Orientation:** Real-time badges (`FREE NOW`, `NEXT UP`) and live clock markers immediately orient the user without manual math.
4. **Lightweight & Battery-Friendly:** Pure CSS/Tailwind layouts, zero canvas/heavy WebGL loops, lightweight interval math with strict memory cleanup.

---

## 2. Application Structure

### Architecture Flow
The application uses a clean single-view state machine with in-place modal screen switching:

```mermaid
flowchart TD
    App[App.tsx Shell & NebulaBackground]
    App -->|isSettingsOpen === false| MainScreen[MainScreen Component]
    App -->|isSettingsOpen === true| SettingsScreen[SettingsScreen Component]

    MainScreen --> Header[Top Bar: Date/Clock + Refresh + Settings]
    MainScreen --> DayStrip[DaySelectorStrip: 3-Slot Center-Focused Window]
    MainScreen --> SyncBanner[SyncStatusBanner: Error / Sample Alert]
    MainScreen --> HeroHeader[Calendar Header: FREE TIME for calendar]
    MainScreen --> HeroCard[FreeTimeDisplay: Hero Free Time Ranges]
    MainScreen --> Timeline[TimelineVisualizer: Monitored Bar + Now Marker]
    MainScreen --> NavButtons[Bottom Actions: Today + Next Day]

    SettingsScreen --> SettingsHeader[Top Bar: Back + Title + Save]
    SettingsScreen --> AppearanceSection[Appearance: Light / Dark / System]
    SettingsScreen --> HoursSection[Monitored Hours: Start / End 24H]
    SettingsScreen --> CalendarsSection[5 Calendar Items: Toggle + Name + URL + Paste]
    SettingsScreen --> SettingsFooter[Version + Attribution]
```

### Application Shell
* **Root Container:** Fixed full-screen wrapper hosting `<NebulaBackground isDarkTheme={isDarkTheme} />` at `-z-10` with transitioning background tones.
* **Content Envelope:** `max-w-xl mx-auto min-h-screen px-4` ensuring consistent layout on mobile, tablet, and desktop viewports.

---

## 3. Screen Inventory

| Screen | State / Route | Purpose | Primary Components | Responsive Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Main Screen** | Root (`/`, `isSettingsOpen: false`) | Displays calculated free time for selected date, 3-day strip navigation, timeline bar, and quick actions. | `MainScreen`, `DaySelectorStrip`, `FreeTimeDisplay`, `TimelineVisualizer`, `SyncStatusBanner` | Constrained to `max-w-xl` (576px) on desktop; full width with 16px gutters on mobile. |
| **Settings Screen** | Overlay (`/`, `isSettingsOpen: true`) | Configure theme preference, monitored working hours, and manage up to 5 iCal calendar feeds. | `SettingsScreen`, Segmented Theme Control, Time Inputs, 5 Calendar Cards with URL paste helpers | Sticky header with blur; scrollable card list; mobile-friendly touch switches. |

---

## 4. Design Tokens

### Color Palette

#### Light Theme Tokens
| Token Role | Hex Code | Tailwind / Context | Usage |
| :--- | :--- | :--- | :--- |
| **Background** | `#FDF8FF` | `bg-[#FDF8FF]` | Canvas base background |
| **Surface Card** | `#FFFFFF` | `bg-white/90`, `bg-white` | Hero cards, Timeline container, Settings panels |
| **Surface Sub-Card / Input** | `#F3EDF7` | `bg-[#F3EDF7]` | Inactive day slots, Segmented track, Calendar rows |
| **Primary Accent** | `#6750A4` | `text-[#6750A4]`, `bg-[#6750A4]` | Active day slot, Primary Next Day / Save buttons |
| **Primary Container** | `#EADDFF` | `bg-[#EADDFF]`, `text-[#381E72]` | Active Today button, Selection highlight |
| **Text Primary** | `#1C1B1F` | `text-[#1C1B1F]` | Main headlines, hero free text, active values |
| **Text Secondary** | `#49454F` | `text-[#49454F]` | Subheadings, labels, unselected slots, timestamps |
| **Border Standard** | `#CAC4D0` / `slate-200` | `border-[#CAC4D0]/40`, `border-slate-200` | Card perimeters, input borders, button borders |
| **Free / Positive Gradient** | `#059669` $\rightarrow$ `#10B981` | `from-[#059669] to-[#10B981]` | Timeline visualizer free ranges, pulse badges |
| **Current Time Needle** | `#FBBF24` | `bg-amber-400` | Real-time position marker on daily timeline |
| **Sync Error / Alert** | `bg-rose-50`, `text-rose-900` | `border-rose-200/80` | SyncStatusBanner for offline/sample feeds |

#### Dark Theme Tokens
| Token Role | Hex Code | Tailwind / Context | Usage |
| :--- | :--- | :--- | :--- |
| **Background** | `#141218` | `bg-[#141218]` | Canvas base dark background |
| **Surface Card (Hero)** | `#28262E` (90%) | `bg-[#28262E]/90` | Main FreeTimeDisplay hero card |
| **Surface Card (Standard)** | `#2B2930` (90%) | `bg-[#2B2930]/90` | Settings cards, Timeline card, Top bar buttons |
| **Surface Sub-Card / Input** | `#1E1B24` | `bg-[#1E1B24]` | Input fields, calendar item boxes, day slots |
| **Primary Accent** | `#D0BCFF` | `text-[#D0BCFF]`, `bg-[#D0BCFF]` | Active day slot, Next Day button, live clock |
| **Primary Container** | `#4F378B` | `bg-[#4F378B]/40`, `text-[#D0BCFF]` | Active Today button, Highlighted slot tag |
| **Text Primary** | `#E6E0E9` | `text-[#E6E0E9]` | Headlines, active slot numbers, time text |
| **Text Secondary** | `#CAC4D0` | `text-[#CAC4D0]` | Labels, unselected text, descriptions |
| **Border Standard** | `#49454F` | `border-[#49454F]/40` | Dark mode container borders |
| **Free / Positive Gradient** | `#10B981` $\rightarrow$ `#34D399` | `from-[#10B981] to-[#34D399]` | Dark mode timeline free spans |
| **Sync Error / Alert** | `bg-rose-950/40`, `text-rose-200` | `border-rose-900/50` | Dark mode offline/sample alert banner |

#### Atmospheric Nebula Ambient Orbs
* **Top-Left Orb:**
  * *Light:* `radial-gradient(circle, rgba(208, 188, 255, 0.55) 0%, rgba(208, 188, 255, 0) 70%)`
  * *Dark:* `radial-gradient(circle, rgba(79, 55, 139, 0.45) 0%, rgba(79, 55, 139, 0) 70%)`
  * *Blur:* `blur-[70px] sm:blur-[110px]`
* **Bottom-Right Orb:**
  * *Light:* `radial-gradient(circle, rgba(255, 216, 228, 0.6) 0%, rgba(255, 216, 228, 0) 70%)`
  * *Dark:* `radial-gradient(circle, rgba(99, 59, 72, 0.4) 0%, rgba(99, 59, 72, 0) 70%)`

---

### Typography Scale

* **Font Family:** `'Outfit', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`  
  Loaded via Google Fonts (`wght@300;400;500;600;700;800;900`).

| Typography Level | Font Size (Tailwind Class / Clamp) | Weight | Tracking / Leading | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display Hero (1 line)** | `text-[clamp(1.4rem,6vw,2.75rem)]` | Black (900) | `tracking-tight leading-tight` | `Free All Day 😊`, `No Free Time 🙁` |
| **Display Hero (Active/Upcoming)** | `text-[clamp(1.25rem,5.2vw,1.95rem)]` | Black (900) | `tracking-tight leading-tight` | Highlighted free time range for Today |
| **Display Hero (Multi-line)** | `text-[clamp(1.15rem,4.6vw,1.75rem)]` | Bold (700) | `tracking-tight leading-tight` | Multiple free time slots |
| **Display Hero (Past Slot)** | `text-[clamp(0.95rem,3.8vw,1.25rem)]` | Medium (500) | `tracking-tight leading-tight` | Expired free time slot earlier in the day |
| **Page Title (H1)** | `text-xl sm:text-2xl` (20px / 24px) | Black (900) / Bold (700) | `tracking-tight leading-tight` | "Show Free Time", "Settings" |
| **Section Title (H2)** | `text-lg` (18px) | Bold (700) | Normal | "Appearance", "Monitored Hours", "Calendars" |
| **Card Header Eyebrow** | `text-[13px] sm:text-[14px]` | Black (900) | `tracking-wider uppercase` | "FREE TIME", "DAILY TIMELINE" |
| **Body / Input Text** | `text-[13.5px] sm:text-[14.5px]` | Medium (500) / Regular (400) | Normal | Inputs, descriptions, calendar names |
| **Day Slot Weekday** | `text-[11px] sm:text-[12px]` | Black (900) | `tracking-wider uppercase` | "MON", "TUE", "WED" on strip |
| **Day Slot Date** | `text-[12.5px] sm:text-[13.5px]` | Extrabold (800) | `tracking-tight leading-tight` | "Aug 15" on strip |
| **Day Slot Preview** | `text-[10.5px] sm:text-[11.5px]` | Medium / Semibold | `leading-tight` | "Free All Day", "4.5hrs free", "Fetching..." |
| **Badges / Live Pills** | `text-[11px]` | Black (900) | `tracking-wider uppercase` | "FREE NOW", "NEXT UP" |

---

### Spacing & Layout Metrics

* **4px (`gap-1`, `px-1`):** Micro gaps between header date items, slot padding.
* **6px (`gap-1.5`):** Day strip slot spacing, tag icon gaps.
* **8px (`gap-2`, `p-2`):** Button icon padding, segmented control track padding.
* **10px (`gap-2.5`, `py-2.5`):** Header control gaps, input vertical padding.
* **12px (`gap-3`, `px-3`):** Navigation button grid gap, hero card content spacing.
* **14px (`gap-3.5`, `py-3.5`):** Settings calendar stack gap, main screen section rhythm.
* **16px (`gap-4`, `p-4`, `px-4`):** Standard mobile container gutter padding, sub-card padding.
* **20px (`p-5`):** Standard settings card padding.
* **24px (`p-6`, `p-6 sm:p-8`):** Hero FreeTimeDisplay card internal padding.
* **54px (`h-[54px]`):** Fixed height for primary bottom action buttons (`Today`, `Next Day`).

---

### Border Radius Hierarchy

* **`rounded-[32px]` (Extra-Extra-Large):** Primary Hero Card (`FreeTimeDisplay`).
* **`rounded-[22px]` (Extra-Large):** Section Cards (`TimelineVisualizer`, Settings Sections).
* **`rounded-[18px] sm:rounded-[20px]` (Large):** Day Selector Strip slots.
* **`rounded-2xl` (16px):** Sub-cards (Calendar item containers, SyncStatusBanner, highlight pill).
* **`rounded-xl` (12px):** Inputs, Segmented picker container.
* **`rounded-lg` (8px):** Segmented picker toggle buttons.
* **`rounded-full` (9999px Pill):** Bottom Action buttons (`Today`, `Next Day`), Header icon buttons, Save button, Toast notification, Timeline bar track.

---

### Shadow Elevation Scale

* **`shadow-xs` / `shadow-sm`:** Secondary buttons, timeline cards, settings sections, save button.
* **`shadow-md`:** Primary action buttons (`Next Day`, active `Today`), active day selector slot, Hero FreeTimeDisplay card.
* **`shadow-lg`:** Floating toast notification.
* **Tonal Tinted Shadow:** `shadow-purple-100/50` (Light mode) and `shadow-purple-950/20` (Dark mode) for high-end ambient depth.

---

## 5. Component Library

### 1. `FreeTimeDisplay`
* **Purpose:** The hero visual block presenting calculated free time intervals for the focused date.
* **Visual Appearance:** `rounded-[32px]` card with subtle ambient corner glow (`blur-2xl`) and centered high-contrast display typography.
* **Variants & States:**
  * *Loading / Startup:* Shows `Loader2` animated spinner + `Fetching Calendar Data` + subtitle `Checking your schedule...`.
  * *All Day Free:* Single large display row `Free All Day 😊`.
  * *No Free Time:* Display row `No Free Time 🙁`.
  * *Multiple Ranges:* Stacks individual time range rows (e.g. `9:00 AM – 11:30 AM`, `2:00 PM – 5:00 PM`) with total free time summary at bottom (`4.5hrs free`).
  * *Real-Time Status:* When viewing "Today", actively ongoing slots show a `FREE NOW` pulse tag with emerald dot; the next upcoming slot shows a `NEXT UP` tag; past slots dim (`opacity-60`).

### 2. `DaySelectorStrip`
* **Purpose:** 3-day sliding navigation window showing `[Yesterday, Active Day, Tomorrow]`.
* **Behavior:** 
  * Middle slot (index 1) is **always** the active, focused date.
  * Clicking the left slot shifts back 1 day; clicking the right slot shifts forward 1 day.
  * Flanked by `ChevronLeft` and `ChevronRight` circular icon buttons.
* **Visual Appearance:**
  * *Active (Center):* High-contrast filled pill (`bg-[#6750A4]` light / `bg-[#D0BCFF]` dark), scaled `scale-[1.02]`, elevated with `shadow-md`.
  * *Today (Non-Active):* Distinct tinted ring (`ring-1 ring-[#6750A4]/20`) with green pulsing dot next to weekday.
  * *Other (Non-Active):* Semi-transparent subtle card (`opacity-80 hover:opacity-100`).

### 3. `TimelineVisualizer`
* **Purpose:** 24-hour or Monitored-Hours progress bar displaying proportional blocks of free time vs. busy time.
* **Elements:**
  * Header label: `DAILY TIMELINE`.
  * Rounded full pill bar track with emerald gradient spans (`from-[#059669] to-[#10B981]`).
  * Live amber vertical needle marker (`bg-amber-400` with white bordered dot) indicating the exact current minute when viewing Today.
  * Left and Right bounds timestamps (e.g., `6:00 AM`, `11:00 PM`) with a bottom legend (`Free` green dot, `Busy` gray dot).

### 4. `SyncStatusBanner`
* **Purpose:** Notice alert for offline calendar sync failure or default sample data warning.
* **Visual Appearance:** `rounded-2xl` banner with `CloudOff` icon in subtle rose tone (`bg-rose-50 text-rose-900` / `bg-rose-950/40 text-rose-200`).

### 5. `SettingsScreen`
* **Purpose:** Full overlay screen to manage configuration.
* **Components:**
  * *Sticky Header:* Backdrop-blurred app bar with `ArrowLeft` back button, "Settings" title, and primary `Save` button.
  * *Appearance Picker:* Segmented 3-way toggle (`Light`, `Dark`, `System`) with active pill sliding appearance.
  * *Monitored Hours:* Dual text inputs with 24H formatting guide and explanatory info note.
  * *Calendar Manager:* Stack of 5 cards with toggle switch, custom name input, URL input, and one-tap `ClipboardPaste` button.
  * *Toast Notification:* Bottom floating pill with `Check` icon confirming saved settings.

---

## 6. Layout System

* **Max Width:** Constrained to `max-w-xl` (576px) for the main shell, and `max-w-md` (448px) for inner cards and controls.
* **Centering:** `mx-auto` on all primary blocks ensuring comfortable reading on ultra-wide desktop monitors and tablets.
* **Vertical Rhythm:**
  * Top Bar: `px-4 py-3`
  * Day Strip: `px-1 py-1`
  * Hero Calendar Header: `-mb-0.5`
  * Hero Card: `my-1`
  * Timeline: `mt-0 mb-1`
  * Bottom Action Grid: `grid grid-cols-2 gap-3 pb-6`
* **Responsive Behavior:**
  * **Mobile (<640px):** Typography scales via CSS `clamp()` to prevent overflow or truncation; touch targets stay $\ge$ 44px.
  * **Desktop ($\ge$640px):** Layout remains centered in a sleek mobile-app format with enhanced hover transitions and elevation.

---

## 7. Responsive Design & Touch Targets

* **Viewport Meta:** `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />`.
* **Zero Truncation Rule:** Text labels on buttons, chips, and day slots use `whitespace-nowrap` with dynamic font scaling (`clamp()`) to avoid multi-line breaks or ellipsis clipping.
* **Touch Target Sizing:**
  * Main Action Buttons: `h-[54px]` (full touch width).
  * Chevron and Top Bar Buttons: `p-2.5 sm:p-3` (minimum 44×44px hit area).
  * Settings Toggle Switches: 36×20px track with full-row clickability.

---

## 8. Interaction & UX Patterns

### 1. Navigation Flow
* **Today Button:** Automatically disabled and dimmed (`opacity-50 cursor-default`) when the centered active date is already Today; becomes an active highlighted primary button when viewing any past or future date.
* **Next Day Button:** Always active; increments selected date by 1 day and slides the 3-day strip window forward.
* **Strip Slot Selection:** Tapping left or right slot shifts focus to that date, re-centering it in the middle.

### 2. Live Time & Schedule Sync
* Live system time ticks every 1 second in the top bar (`[Day], [Month] [Day], [Year] | [H:MM AM/PM]`).
* Real-time slot status (`FREE NOW`, `NEXT UP`, `PAST`) updates every 10 seconds.
* Refresh Button triggers an asynchronous multi-day re-fetch with a smooth continuous 360° spin animation (`animate-spin text-purple-500`).

### 3. Settings & Persistence
* All configurations (`AppSettings`, `CalendarConfig[]`) persist in `localStorage` under keys:
  * `sft_app_settings`
  * `sft_calendar_configs`
* When saving, calendar URLs are automatically sanitized and normalized (e.g. converting `webcal://` and Google Calendar sharing links to direct `.ics` feeds).

---

## 9. Visual States Reference

| Component / State | Visual Treatment (Light) | Visual Treatment (Dark) |
| :--- | :--- | :--- |
| **Button Default (Primary Next)** | `bg-[#6750A4] text-white shadow-md` | `bg-[#D0BCFF] text-[#381E72] shadow-md` |
| **Button Hover** | `hover:bg-[#7D5260]` | `hover:bg-[#E8DEF8]` |
| **Button Active / Press** | `active:scale-[0.98]` | `active:scale-[0.98]` |
| **Button Disabled (Today on Today)** | `bg-slate-100/60 text-slate-400 border-slate-200` | `bg-[#232127]/40 text-[#CAC4D0]/30 border-[#36343B]/30` |
| **Input Focus** | `border-[#6750A4] ring-0` | `border-[#D0BCFF] text-white` |
| **Active Slot (Day Strip)** | `bg-[#6750A4] text-white scale-[1.02] shadow-md` | `bg-[#D0BCFF] text-[#381E72] scale-[1.02] shadow-md` |
| **Today Slot (Unselected)** | `bg-[#F3EDF7] border-[#6750A4]/45 ring-1 ring-[#6750A4]/20` | `bg-[#381E72]/45 border-[#D0BCFF]/60 ring-1 ring-[#D0BCFF]/30` |
| **Slot (Past Range Highlight)** | `opacity-60 text-[#64748B]/50` | `opacity-60 text-[#94A3B8]/45` |
| **Slot (Active Free Now)** | `bg-[#6750A4]/10 border-[#6750A4]/25 ring-1 ring-[#6750A4]/15` | `bg-[#4F378B]/25 border-[#D0BCFF]/30 ring-1 ring-[#D0BCFF]/15` |

---

## 10. Icons & Assets

* **Icon Set:** `lucide-react`
  * `RefreshCw` — Calendar sync refresh.
  * `Settings` — Open settings modal.
  * `ChevronLeft`, `ChevronRight` — Day strip pagination.
  * `ArrowLeft` — Settings back navigation.
  * `Moon`, `Sun` — Appearance mode indicator.
  * `Clock` — Monitored hours section header.
  * `Calendar` — Calendar feed section header.
  * `ClipboardPaste` — Quick paste from device clipboard.
  * `Check` — Settings save confirmation.
  * `CloudOff` — Sync warning indicator.
  * `Loader2` — Fetching state spinner.
* **Favicon & Web App Manifest:**
  * `/favicon.svg` (Purple calendar dial icon).
  * `/manifest.json` (Configured with standalone PWA display and `#6750A4` theme color).

---

## 11. Technical Architecture & File Map

* **Frontend Framework:** React 18+ (TypeScript), Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`).
* **Backend Server:** Express 4 on port 3000 (`server.ts`) acting as an iCal proxy endpoint (`/api/fetch-calendar`) to bypass browser CORS headers.
* **Key Source Files:**
  * `src/App.tsx` — Main application state, theme detector, and multi-day preload orchestrator.
  * `src/components/MainScreen.tsx` — Main dashboard layout, header date/clock, and button triggers.
  * `src/components/DaySelectorStrip.tsx` — 3-day navigation strip with active center slot.
  * `src/components/FreeTimeDisplay.tsx` — Hero free time visualizer and real-time state tags.
  * `src/components/TimelineVisualizer.tsx` — Daily timeline bar with current time position needle.
  * `src/components/SettingsScreen.tsx` — Settings management, theme picker, and calendar URL config.
  * `src/components/NebulaBackground.tsx` — Background atmospheric radial gradients.
  * `src/utils/calendarRepository.ts` — iCal fetching, CORS proxy handling, merging busy spans, and calculating free minute intervals.
  * `src/utils/icalParser.ts` — RFC 5545 iCalendar format parser, recurring RRULE expansion, and time zone normalizer.
  * `src/types.ts` — TypeScript interfaces for settings, calendar configs, time intervals, and day results.

---

## 12. Design Consistency Rules for Developers & AI Agents

1. **Maintain M3 Tonal Palette:** Do not introduce random neon colors or arbitrary blue/purple gradients. Strictly use the defined `#6750A4` / `#D0BCFF` primary palette and emerald status accents.
2. **Respect the 3-Block Strip Rule:** The Day Selector Strip must **always** keep the selected active date in the middle slot (index 1).
3. **Preserve Fluid Typography:** Never use hardcoded large pixel font sizes that overflow on 320px mobile screens; use Tailwind `clamp()` formulas.
4. **Preserve Full-Stack Proxy Safety:** All remote calendar fetches must pass through `/api/fetch-calendar` in `server.ts` or fallback CORS proxy relays to prevent CORS blocking.
5. **No Visual Clipping:** Keep `whitespace-nowrap` on pill labels and ensure buttons have 2:1 horizontal-to-vertical padding ratios.
6. **Preserve Real-Time Awareness:** Any changes to time evaluation must account for the live time interval timers and clean up intervals on unmount.
