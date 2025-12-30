# Portfolio Monitoring App - Design Guidelines

## Design Approach

**Selected System:** Apple Human Interface Guidelines + Financial Dashboard Patterns (Robinhood, Wealthfront)

**Justification:** This utility-focused financial monitoring tool requires clarity, data density, and trust. Apple's design language provides the clean, premium aesthetic requested while financial dashboard patterns ensure optimal data comprehension.

**Core Principles:**
1. Information clarity over decoration
2. Scannable hierarchy for rapid data parsing
3. Consistent patterns for financial metrics
4. Subtle, purposeful animations for live updates

---

## Typography System

**Font Family:** 
- Primary: SF Pro (Apple) or Inter (fallback) via Google Fonts
- Monospace: SF Mono or Roboto Mono for financial figures

**Hierarchy:**
- Page Titles: 32px, Weight 700
- Section Headers: 24px, Weight 600
- Card Titles: 18px, Weight 600
- Body Text: 16px, Weight 400
- Financial Figures: 20px, Weight 600, Monospace
- Small Labels: 14px, Weight 500
- Timestamps: 12px, Weight 400

**Treatment:**
- All financial numbers in monospace for alignment
- Positive values with "+" prefix
- Percentage changes always shown with sign (+/-)
- Currency symbols consistent across interface

---

## Layout System

**Spacing Primitives:** Tailwind units of 2, 4, 6, 8, 12, 16
- Component padding: p-4 to p-6
- Section spacing: gap-8 to gap-12
- Card internal spacing: p-6
- Table cell padding: px-4 py-3

**Grid Structure:**
- Sidebar: Fixed 240px width
- Main content: Fluid with max-w-7xl container
- Responsive breakpoints: Standard Tailwind (sm, md, lg, xl)

**Layout Patterns:**
- Sidebar always visible on desktop (lg:)
- Mobile: Bottom tab bar replaces sidebar
- Sticky header with 64px height
- Content area: pt-6 px-8

---

## Component Library

### Navigation

**Sidebar (Desktop):**
- Fixed left position, full height
- Each nav item: h-12, px-4, rounded-lg hover states
- Active state: Subtle background treatment
- Icon + Label layout (gap-3)
- Grouped sections with dividers (Public/Private/Other)

**Mobile Navigation:**
- Fixed bottom tab bar
- 5 primary routes max
- Icon-only with labels on active state
- Safe area padding for modern devices

**Header:**
- Sticky, backdrop blur treatment
- Left: Page title (text-2xl font-semibold)
- Center: Time range pill selector (1D, 1W, 1M, 1Y, 5Y)
- Right: Currency dropdown + Last updated timestamp
- CTA button: "Add Holding" (primary style)

### KPI Cards

**Structure:**
- Rounded-xl cards with subtle borders
- Grid layout: grid-cols-1 md:grid-cols-2 lg:grid-cols-5
- Internal padding: p-6
- Label above value (text-sm, opacity-70)
- Value: Large monospace font (text-3xl)
- Delta below: smaller size with +/- indicator (text-lg)
- Trend micro-chart optional (sparkline, h-8)

**Variations:**
- Portfolio Value: Emphasized size (text-4xl)
- P/L Cards: Delta prominently displayed
- IRR: Annualized label clearly shown

### Charts (Apple Stocks Style)

**Visual Treatment:**
- Minimal chrome - no heavy gridlines
- Single smooth stroke path (stroke-width: 2)
- Subtle gradient fill below line (opacity: 0.1)
- Clean tooltip on hover with rounded corners
- X-axis: Only start/end labels
- Y-axis: 3-4 values maximum, right-aligned
- No chart border
- Responsive height: h-64 on mobile, h-96 on desktop

**Time Range Integration:**
- Active range highlighted in selector
- Chart animates smoothly on range change (300ms ease)
- Price precision adjusts based on range (more decimal for 1D)

### Tables (Notion-Style)

**Structure:**
- Full-width with horizontal scroll on mobile
- Sticky header row
- Row height: h-16 for comfortable scanning
- Alternating row treatment for readability
- Hover state on entire row
- Click row → navigate to detail

**Column Design:**
- Name/Symbol: Left-aligned, font-semibold
- All numbers: Right-aligned, monospace
- Status indicators: Small badges (rounded-full px-3 py-1)
- Live price: Include "LIVE" pulse indicator
- Last Updated: Relative time (text-xs, opacity-60)

**Filters:**
- Horizontal filter bar above table
- Pill-style selectors for categories
- Multi-select dropdowns for complex filters
- Active filter count badge

### Holding Detail Page

**Layout:**
- Full-width hero chart: h-96
- Below chart: 2-column grid (lg:grid-cols-2)
  - Left: Metrics cards (3x2 grid)
  - Right: Cashflow timeline table
- Notes section: Full width, textarea-style

**Cashflow Timeline:**
- Compact table showing all transactions
- Date | Type | Amount columns
- Negative/Positive value indicators
- Running total column
- Final row: Current value (emphasized)

### Settings Page

**Organization:**
- Stacked sections with clear headers
- Each setting: Label + Control + Helper text
- API Status: Connection indicator badge
- FX Rates: Editable table (Currency | Rate | Edit button)
- Toggle switches for boolean settings
- Danger zone at bottom: Reset options with warnings

### Loading & Update States

**Auto-refresh Indicator:**
- Subtle spinner in header (16px)
- Timestamp updates live
- No jarring full-page reloads
- Individual cards refresh independently

**Skeleton Loading:**
- Pulse animation for loading cards
- Preserve layout to prevent shift
- Load critical KPIs first, then charts

**Error States:**
- Inline error messages in cards
- Banner for API connection issues
- Graceful degradation: show cached with timestamp
- Retry CTA prominently displayed

---

## Micro-Interactions

**Purposeful Only:**
- Price update: Subtle flash effect (200ms)
- Portfolio value change: Number counter animation
- Card hover: Translate-y lift effect (2px, shadow increase)
- Button clicks: Scale down slightly (scale-95)
- NO continuous animations or sparkles
- NO chart animations except on data change

---

## Responsive Behavior

**Desktop (lg+):**
- Sidebar always visible
- Multi-column KPI grids
- Full table width

**Tablet (md):**
- Sidebar toggleable
- 2-column KPI grids
- Table horizontal scroll

**Mobile (base):**
- Bottom tab navigation
- Single column KPIs (stacked)
- Simplified table (key columns only)
- Swipe gestures for time ranges

---

## Data Visualization Principles

1. **Hierarchy First:** Most important metrics prominent
2. **Consistent Formatting:** Same data type = same treatment everywhere
3. **Contextual Precision:** More decimals for small values, fewer for large
4. **Status Clarity:** Online/offline/stale states always visible
5. **Trust Signals:** Last updated time, data source badges

This design creates a professional, Apple-quality financial dashboard that prioritizes data clarity and usability while maintaining visual sophistication.