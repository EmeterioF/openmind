# OpenMind — Generic JSON Planning Tool

## What

A shareable, project-agnostic planning tool. Users scaffold a project with `npx openmind new <name>`, edit plans via HTML dashboards (shadcn-html components), and LLMs navigate via a generated relationships index. Zero build step — pure HTML/CSS/JS. MIT License.

## Directory structure

```
F:\openmind\
├── bin/openmind.py              ← CLI entry
├── data/                        ← empty, users create projects
├── views/                       ← empty, users create projects
├── .internal/
│   ├── lib/components/          ← shadcn-html + changers + charts
│   ├── shared/                  ← shared.js, shared.css, tokens
│   ├── templates/               ← starter JSON + HTML
│   └── tools/                   ← server.py, validate.py, schemas
├── context.json
├── package.json                 ← npm: npx openmind new <name>
├── serve.bat
├── LICENSE
└── README.md
```

## Plans

| File | Scope |
|------|-------|
| `01-core.md` | Scaffold dirs, copy lib components, copy shared |
| `02-changers.md` | 5 field changers (color, enum, ref, number, bool) |
| `03-charts.md` | Progress bars, Chart.js wrapper, timeline |
| `04-tools.md` | server.py, validate.py, JSON schemas |
| `05-templates-cli.md` | Starter templates + CLI scaffolder |

## Implementation order

1. `01-core.md` — foundation
2. `02-changers.md` — field changers (depends on core)
3. `03-charts.md` — visualization (depends on core)
4. `04-tools.md` — backend (depends on core)
5. `05-templates-cli.md` — templates + CLI (depends on all above)

## Key design decision

Templates are empty shells. AGENTS.md instructs the LLM to create appropriate JSON/HTML based on what the user is building. The tool is project-agnostic — the LLM decides the structure.

## Notes

- No React, no Tailwind, no build step
- All UI components copied locally (offline-ready)
- Chart.js via CDN (optional, charts degrade gracefully without it)
- `.internal/` hides implementation from users
- Global context.json at root
- Auto-discover projects in data/
- Schema-agnostic: no fixed domain, but AGENTS.md conventions guide the LLM
- LLM creates domain-specific files via AGENTS.md instructions
