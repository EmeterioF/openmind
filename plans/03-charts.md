# Plan 03 — Chart & Visualization Components

## Goal

Build progress bars, Chart.js wrapper, and timeline components for data visualization.

## Components

### 1. Progress bars — `.internal/lib/components/progress/`

Pure CSS progress bars matching shadcn-html style.

**HTML usage:**
```html
<div class="progress-bar">
  <div class="progress-fill" style="width: 60%"></div>
</div>
```

**Variants:**
- Default (primary color)
- Success (green)
- Warning (yellow)
- Destructive (red)

**Files:**
- `progress.css`

### 2. Chart.js wrapper — `.internal/lib/components/charts/`

Thin wrapper around Chart.js (loaded via CDN). Auto-creates charts from `data-chart` attributes.

**HTML usage:**
```html
<canvas data-chart="pie" data-chart-data='{
  "labels": ["Category A", "Category B", "Category C"],
  "datasets": [{"data": [13, 5, 6], "backgroundColor": ["#00BFFF", "#FF4444", "#00FF41"]}]
}'></canvas>
```

**Supported types:** `pie`, `bar`, `line`, `doughnut`

**Behavior:**
- `initCharts()` scans `[data-chart]` elements
- Parses `data-chart-data` JSON
- Creates Chart.js instance with shadcn theme colors
- Auto-applies dark mode styling

**Files:**
- `charts.css`
- `charts.js`

### 3. Timeline — `.internal/lib/components/timeline/`

CSS + JS timeline/gantt for build phases or milestones.

**HTML usage:**
```html
<div class="timeline" data-timeline='[
  {"label": "Milestone 1", "start": 0, "end": 30, "status": "done"},
  {"label": "Milestone 2", "start": 25, "end": 60, "status": "active"},
  {"label": "Milestone 3", "start": 55, "end": 100, "status": "pending"}
]'></div>
```

**Behavior:**
- Renders horizontal bar chart
- Each item has label, start/end percentage, status color
- Status colors: done (green), active (cyan), pending (muted)

**Files:**
- `timeline.css`
- `timeline.js`

## Chart.js CDN

Add to dashboard HTML templates:
```html
<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
```

## Files to create

| File | Purpose |
|------|---------|
| `.internal/lib/components/progress/progress.css` | Progress bar styles |
| `.internal/lib/components/charts/charts.css` | Chart wrapper styles |
| `.internal/lib/components/charts/charts.js` | Chart.js wrapper |
| `.internal/lib/components/timeline/timeline.css` | Timeline styles |
| `.internal/lib/components/timeline/timeline.js` | Timeline logic |

## Integration

Add `initCharts()` and `initTimelines()` to `shared.js`, called after `render(data)` in `initDashboard()`.

**UX considerations:**
- Charts gracefully degrade: if Chart.js not loaded, show static data table instead
- Timelines render immediately (pure CSS, no dependencies)
- Progress bars render immediately (pure CSS)
- All visualizations auto-update when data changes (re-init on render)
