# Plan 05 — Templates & CLI Scaffolder

## Goal

Create empty starter templates and CLI tool. AGENTS.md instructs the LLM to create appropriate JSON/HTML based on user context.

## 1. Templates — `.internal/templates/`

Templates are **empty shells** — no domain-specific content.

### data/ — Empty starter JSON

**project.json:**
```json
{
  "name": "",
  "description": "",
  "version": "0.1.0",
  "lastUpdated": ""
}
```

That's it. The LLM creates additional JSON files based on what the user is building (game, app, business plan, research project, etc.).

**Note:** The `name` field satisfies the base schema. Files without `id` fields are valid — validation is conditional.

### views/ — Empty HTML shells

**index.html** — Dashboard shell that:
- Reads project name from URL
- Auto-discovers JSON files in `data/{project}/` via `/api/projects/{name}/files`
- Renders tabs based on what JSON files exist
- Each tab = one JSON file
- Calls `initDashboard(dataPath, source, getDataFn, defaultTab)` per tab

**initDashboard contract:**
- `dataPath`: relative URL to JSON file (e.g., `/data/my-project/project.json`)
- `source`: filename for context tracking (e.g., `project.json`)
- `getDataFn`: function returning current data (usually `() => window.DATA`)
- `defaultTab`: initial tab name (e.g., `overview`)

**No domain-specific dashboards.** The LLM generates appropriate HTML when the user creates a new project.

### How it works

1. User runs `python bin/openmind.py new my-project`
2. Gets empty `data/my-project/project.json` + shell `views/my-project/index.html`
3. User tells LLM what they're building (e.g., "I'm building a recipe management app")
4. LLM reads AGENTS.md, follows instructions to:
   - Create `recipes.json`, `categories.json`, `inventory.json` etc.
   - Create matching dashboard HTML with appropriate tabs
   - Use changers for colors, enums, refs
   - Set up relationships between files

## 2. CLI Scaffolder — `bin/openmind.py`

**Usage:**
```
python bin/openmind.py new <project-name>
```

**Behavior:**
1. Validate project name (alphanumeric + underscores/hyphens)
2. Check `data/<name>/` doesn't already exist
3. Create `data/<name>/project.json` (empty starter)
4. Create `views/<name>/index.html` (dashboard shell)
5. Print: "Project '<name>' created. Tell the LLM what you're building."

**Also supports:**
```
python bin/openmind.py list              ← list all projects
python bin/openmind.py validate <name>   ← validate a project
python bin/openmind.py index <name>      ← generate _relationships.json
```

## 3. AGENTS.md — LLM instructions

AGENTS.md at root tells the LLM. Full draft:

```markdown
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
```

The LLM uses this as its API contract for generating project files.

## Files to create

| File | Purpose |
|------|---------|
| `.internal/templates/data/project.json` | Empty starter |
| `.internal/templates/views/index.html` | Dashboard shell |
| `bin/openmind.py` | CLI scaffolder |
| `package.json` | npm distribution (npx support) |
| `AGENTS.md` | LLM instructions |

## 4. package.json — npm distribution

```json
{
  "name": "openmind",
  "version": "1.0.0",
  "description": "Generic JSON planning tool with HTML dashboards and LLM navigation",
  "bin": {
    "openmind": "bin/openmind.py"
  },
  "keywords": ["planning", "json", "llm", "dashboard"],
  "license": "MIT"
}
```

This enables: `npx openmind new <project-name>`
