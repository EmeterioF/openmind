# Plan 01 — Core Infrastructure

## Goal

Scaffold `F:\openmind` with directories, copy generic shadcn-html components, copy shared JS/CSS.

## Steps

### 1. Create directory structure

```
F:\openmind\
├── bin/
├── data/
├── views/
├── .internal/
│   ├── lib/components/
│   ├── shared/
│   ├── templates/
│   └── tools/
└── plans/
```

### 2. Copy shadcn-html components from game-maker (offline, no CDN)

Source: `F:\game-maker\views\shunpo\lib\components\`

All CSS is copied locally — fully offline. No CDN dependencies for UI components.

Copy these to `.internal/lib/components/`:
- `button/button.css` + `button/component-skill.md`
- `card/card.css` + `card/component-skill.md`
- `tabs/tabs.css` + `tabs/tabs.js` + `tabs/component-skill.md`
- `input/input.css` + `input/component-skill.md`
- `badge/badge.css` + `badge/component-skill.md`
- `table/table.css` + `table/component-skill.md`

Also copy:
- `F:\game-maker\views\shunpo\lib\default-semantic-tokens.css` → `.internal/shared/lib/default-semantic-tokens.css`

### 3. Copy shared JS/CSS

Source: `F:\game-maker\views\shunpo\`

Copy to `.internal/shared/`:
- `shared.js` — auto-save, context, toast, tabs, data binding
- `shared.css` — dark theme, editable inputs, grid, toast styles

**STRIP before copying shared.js:**
- Remove `badgeClass()` (line 376-380) — game-specific
- Remove `unlockLabel()` (line 382-389) — game-specific
- Keep only generic infrastructure: Toast, debounce, getNested/setNested, AutoSave, Context, Tab Switching, initDashboard, addItem, removeItem

**STRIP from shared.css:**
- Remove any Shunpo-specific color overrides (keep generic dark theme)

**CSS import strategy:**
- `shared.css` imports base component CSS (button, card, tabs, input, badge, table)
- New components (changers, charts, timeline, progress) are imported by each dashboard HTML as needed
- Template `index.html` includes: `<link rel="stylesheet" href="../.internal/shared/shared.css">` plus additional component imports

**Add to shared.js initDashboard():**
After `render(data)` call, add hooks for:
```js
if (typeof initChangers === 'function') initChangers();
if (typeof initCharts === 'function') initCharts();
if (typeof initTimelines === 'function') initTimelines();
```

### 4. Create context.json

```json
{"contexts": []}
```

### 5. Create .gitignore

```
context.json
data/*/
!data/
__pycache__/
*.pyc
```

Note: `data/*/` is user content — optionally committed. `.internal/` is framework — committed.

### 6. Create serve.bat

```bat
@echo off
start http://localhost:8080
python "%~dp0.internal\tools\server.py" %1
```

### 7. Create README.md

Usage instructions:
- Quick start: `npx openmind new <name>` (or `python bin/openmind.py new <name>`)
- Start server: `python .internal/tools/server.py` or double-click `serve.bat`
- Open dashboard: `http://localhost:8080/views/<name>/index.html`
- MIT License

### 8. Create LICENSE

MIT License file at root.

## Files created/modified

| File | Action |
|------|--------|
| `F:\openmind\bin\` | Create dir |
| `F:\openmind\data\` | Create dir (empty) |
| `F:\openmind\views\` | Create dir (empty) |
| `F:\openmind\.internal\lib\components\` | Create + copy CSS + component-skill.md |
| `F:\openmind\.internal\shared\` | Create + copy JS/CSS (stripped) |
| `F:\openmind\.internal\templates\` | Create dir |
| `F:\openmind\.internal\tools\` | Create dir |
| `F:\openmind\context.json` | Create |
| `F:\openmind\.gitignore` | Create |
| `F:\openmind\serve.bat` | Create |
| `F:\openmind\README.md` | Create |
| `F:\openmind\LICENSE` | Create (MIT) |
| `F:\openmind\package.json` | Create (npm distribution) |
