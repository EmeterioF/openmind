# Plan 04 — Backend Tools

## Goal

Rewrite server.py for auto-discovery, validate.py for relationship indexing, create a base schema.

## 1. server.py — `.internal/tools/server.py`

Auto-discovers projects in `data/` folder.

**Endpoints:**

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/projects` | List all projects (scan `data/` dirs) |
| GET | `/api/projects/{name}/files` | List JSON files in a project |
| GET | `/api/context` | Read `context.json` |
| POST | `/api/context` | Update `context.json` |
| POST | `/api/context/clear` | Reset context |
| POST | `/api/save/{path}` | Save any JSON file |
| GET | `/*` | Serve static files |

**`/api/projects` response:**
```json
{"projects": ["my-project", "another-app"]}
```

**`/api/projects/{name}/files` response:**
```json
{"files": ["project.json", "recipes.json", "inventory.json"]}
```

**Security:**
- Resolve all paths with `os.path.realpath()` before checking ROOT
- Reject paths that escape ROOT (path traversal protection)
- Only serve `.json` files via API

**Path resolution:**
Since server.py is at `.internal/tools/server.py`, ROOT must go 3 levels up:
```python
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
```

## 2. validate.py — `.internal/tools/validate.py`

Two modes:
- `python validate.py <project>` — validate project JSON structure
- `python validate.py <project> --index` — generate `_relationships.json`

**Validation (no fixed schemas):**
Since the tool is schema-agnostic, validation checks:
- All JSON files are valid JSON
- All `$ref` targets resolve to existing IDs
- No duplicate IDs within a file
- Required base fields exist (`name` in project.json)

**Validation algorithm:**
1. Scan `data/{project}/` for `*.json` files (skip `_relationships.json`)
2. For each file:
   - Parse JSON, report syntax errors
   - If has `id` field: check pattern `^[a-z0-9_]+$`, check no duplicates in file
   - If has `$ref` fields: parse `file.json#/path/to/id`, resolve path, check target exists
3. Report errors with file + path location

**Relationship indexing:**
- Scan all JSON files for `$ref`, `id`, and cross-references
- Generate `_relationships.json` in project root

**`$ref` syntax:**
```json
{"$ref": "recipes.json#/recipes/0/id"}
```
Points to `recipes.json`, path `recipes/0/id`.

**Output structure:**
```json
{
  "generated": "ISO timestamp",
  "project": "project-name",
  "refs": {
    "recipe_123": {
      "type": "recipe",
      "file": "recipes.json",
      "referenced_by": ["inventory.json"],
      "references": ["categories.json"]
    }
  },
  "by_type": {
    "recipe": ["recipe_123", "recipe_456"],
    "category": ["cat_1", "cat_2"]
  },
  "by_file": {
    "recipes.json": ["recipe", "ingredient"],
    "inventory.json": ["stock_item"]
  }
}
```

## 3. Base Schema — `.internal/tools/schemas/base.json`

Base schema that project JSON files can satisfy:

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "name": { "type": "string" }
  },
  "required": ["name"]
}
```

**Validation is conditional:**
- `id` field: validated only if present (pattern: `^[a-z0-9_]+$`)
- `$ref` targets: validated only if present
- Duplicate IDs: checked only within files that have `id` fields
- Config-only files (no `id`, no `$ref`) pass with just `name`

The LLM can create project-specific schemas in `data/{project}/schemas/` for stricter validation.

## Files to create

| File | Purpose |
|------|---------|
| `.internal/tools/server.py` | HTTP server with auto-discovery |
| `.internal/tools/validate.py` | Validation + relationship index |
| `.internal/tools/schemas/base.json` | Base schema for all JSON files |
