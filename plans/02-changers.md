# Plan 02 — Field Changers

## Goal

Build 5 reusable field changer components that auto-render based on `data-changer` attribute. Each changer binds to `AutoSave` on change.

## Components

All in `.internal/lib/components/changers/`.

### 1. color-changer.js

**Renders:** Color picker input + hex text input + preview swatch

**HTML usage:**
```html
<input data-path="config.primaryColor" data-changer="color" />
```

**Behavior:**
- Shows a small color swatch + hex input
- Clicking swatch opens native `<input type="color">`
- On change: updates `data-path` value, calls `AutoSave.markDirty()` + `AutoSave.scheduleSave()`

### 2. enum-changer.js

**Renders:** Select dropdown from `data-options` JSON array

**HTML usage:**
```html
<select data-path="items.0.status" data-changer="enum" data-options='["active","draft","archived"]' />
```

**Behavior:**
- Parses `data-options` as JSON array
- Creates `<select>` with `<option>` for each value
- On change: updates `data-path`, auto-saves

### 3. ref-changer.js

**Renders:** Select dropdown populated from `_relationships.json`

**HTML usage:**
```html
<select data-path="items.0.categoryRef" data-changer="ref" data-ref-type="category" />
```

**Behavior:**
- Fetches `_relationships.json` from project root
- Filters `by_type[data-ref-type]` for options
- Creates `<select>` with matching IDs
- On change: updates `data-path`, auto-saves
- **Error handling:**
  - 404 (file not found): show "Run `openmind.py index` first", fallback to free-text input
  - Invalid JSON: show "Invalid relationships file", fallback to free-text input
  - No matches for `data-ref-type`: show "No items of type '{type}' found"

### 4. number-changer.js

**Renders:** Input with +/- stepper buttons, min/max support

**HTML usage:**
```html
<input data-path="config.maxRetries" data-changer="number" data-min="0" data-max="10" data-step="1" />
```

**Behavior:**
- Shows `-` button, number input, `+` button
- Respects `data-min`, `data-max`, `data-step` attributes
- On change: updates `data-path`, auto-saves

### 5. bool-changer.js

**Renders:** Toggle switch

**HTML usage:**
```html
<input data-path="settings.enableNotifications" data-changer="bool" />
```

**Behavior:**
- Shows a toggle switch (CSS-only, no dependency)
- Reads current boolean value from data
- On toggle: updates `data-path`, auto-saves

### 6. changers.css

Shared styles for all changers:
- `.changer-color` — swatch + input layout
- `.changer-enum` — styled select
- `.changer-ref` — styled select with loading state
- `.changer-number` — stepper layout with +/- buttons
- `.changer-bool` — toggle switch

## Integration with shared.js

Add `initChangers()` function to `shared.js`:
- Scans DOM for `[data-changer]` elements
- Calls appropriate changer init based on `data-changer` value
- Called after `render(data)` in `initDashboard()`
- Silent fallback: if changer type unknown, leave element as-is (no errors)
- Loading state: ref-changer shows "Loading..." while fetching relationships

## Files to create

| File | Purpose |
|------|---------|
| `.internal/lib/components/changers/color-changer.js` | Color picker |
| `.internal/lib/components/changers/enum-changer.js` | Enum dropdown |
| `.internal/lib/components/changers/ref-changer.js` | Ref dropdown |
| `.internal/lib/components/changers/number-changer.js` | Number stepper |
| `.internal/lib/components/changers/bool-changer.js` | Toggle switch |
| `.internal/lib/components/changers/changers.css` | Shared styles |

## Files to modify

| File | Change |
|------|--------|
| `.internal/shared/shared.js` | Add `initChangers()` function |
