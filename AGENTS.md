# AGENTS.md — OpenMind

## What this is
A JSON-based planning tool. Each project lives in `data/{name}/` with HTML dashboards in `views/{name}/`.

## How projects work
1. User runs `python bin/openmind.py new <name>`
2. Empty `data/<name>/project.json` + `views/<name>/index.html` created
3. User tells you what they're building
4. You create JSON files + matching dashboards

## When user creates a new project
1. Ask what they're building
2. Create JSON files in `data/{project}/`:
   - Each file = one domain concept (e.g., recipes.json, inventory.json)
   - Each file has a top-level array or object
   - Items with IDs use snake_case (e.g., "recipe_123")
   - Cross-references use: `{"$ref": "other.json#/items/0/id"}`
3. Create dashboard HTML in `views/{project}/`:
   - One `index.html` per project
   - Tabs auto-generated from JSON files
   - Use changers for typed fields:
     - `data-changer="color"` for hex colors
     - `data-changer="enum"` with `data-options='[...]'` for dropdowns
     - `data-changer="ref"` with `data-ref-type="..."` for cross-refs
     - `data-changer="number"` for numeric values
     - `data-changer="bool"` for toggles
   - Consistent CRUD: Add button, Delete button, Edit inline
4. Run `python bin/openmind.py index <project>` to generate relationships

## When user edits a project
1. Read current JSON files
2. Understand relationships between files
3. Make changes maintaining consistency
4. Run `python bin/openmind.py validate <project>` to check

## JSON conventions
- Dates: ISO 8601
- IDs: snake_case
- Cross-refs: `{"$ref": "file.json#/path/to/id"}`
- No trailing commas

## HTML conventions
- Import shared CSS: `<link rel="stylesheet" href="/.internal/shared/shared.css">`
- Import component CSS as needed
- Each dashboard calls `initDashboard(dataPath, source, getDataFn, defaultTab)`
- `render(data)` populates DOM from window.DATA
