# OpenMind

Generic JSON planning tool with HTML dashboards and LLM navigation.

## Quick Start

```bash
# Create a new project
python bin/openmind.py new my-project

# Start the server
python .internal/tools/server.py
# Or double-click serve.bat

# Open dashboard
# http://localhost:8080/views/my-project/index.html
```

## What is this?

A shareable, project-agnostic planning tool. Users scaffold a project with `python bin/openmind.py new <name>`, edit plans via HTML dashboards (shadcn-html components), and LLMs navigate via a generated relationships index.

Zero build step — pure HTML/CSS/JS.

## How it works

1. **Create project:** `python bin/openmind.py new <name>`
2. **Tell the LLM** what you're building
3. **LLM creates** JSON data files + matching HTML dashboards
4. **Edit via browser** — auto-save, inline editing, context toggles
5. **Validate:** `python bin/openmind.py validate <name>`
6. **Index relationships:** `python bin/openmind.py index <name>`

## CLI Commands

| Command | Description |
|---------|-------------|
| `python bin/openmind.py new <name>` | Create a new project |
| `python bin/openmind.py list` | List all projects |
| `python bin/openmind.py validate <name>` | Validate project JSON |
| `python bin/openmind.py index <name>` | Generate `_relationships.json` |

## Architecture

```
F:\openmind\
├── bin/openmind.py              ← CLI entry
├── data/                        ← user projects (auto-discovered)
├── views/                       ← user dashboards (auto-discovered)
├── .internal/
│   ├── lib/components/          ← shadcn-html + changers + charts
│   ├── shared/                  ← shared.js, shared.css, tokens
│   ├── templates/               ← starter JSON + HTML
│   └── tools/                   ← server.py, validate.py, schemas
├── context.json
├── serve.bat
├── LICENSE
└── README.md
```

## License

MIT
