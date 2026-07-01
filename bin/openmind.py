#!/usr/bin/env python3
"""OpenMind CLI — scaffold, list, validate, and index projects.

Usage:
    python openmind.py new <project-name>      Create a new project
    python openmind.py list                     List all projects
    python openmind.py validate <project-name>  Validate a project
    python openmind.py index <project-name>     Generate _relationships.json
"""

import json
import os
import re
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, 'data')
VIEWS_DIR = os.path.join(ROOT, 'views')
TEMPLATES_DIR = os.path.join(ROOT, '.internal', 'templates')

NAME_PATTERN = re.compile(r'^[a-z0-9_\-]+$')


def cmd_new(name):
    """Create a new project with empty starter files."""
    if not name:
        print('Error: project name required')
        sys.exit(1)

    if not NAME_PATTERN.match(name):
        print(f'Error: invalid project name "{name}" — use lowercase alphanumeric, hyphens, underscores')
        sys.exit(1)

    project_data_dir = os.path.join(DATA_DIR, name)
    project_views_dir = os.path.join(VIEWS_DIR, name)

    if os.path.exists(project_data_dir):
        print(f'Error: project "{name}" already exists')
        sys.exit(1)

    # Create directories
    os.makedirs(project_data_dir, exist_ok=True)
    os.makedirs(project_views_dir, exist_ok=True)

    # Copy template project.json
    template_json = os.path.join(TEMPLATES_DIR, 'project.json')
    with open(template_json, 'r', encoding='utf-8') as f:
        project = json.load(f)
    project['name'] = name

    out_json = os.path.join(project_data_dir, 'project.json')
    with open(out_json, 'w', encoding='utf-8') as f:
        json.dump(project, f, indent=2)

    # Copy template index.html
    template_html = os.path.join(TEMPLATES_DIR, 'index.html')
    with open(template_html, 'r', encoding='utf-8') as f:
        html = f.read()
    with open(os.path.join(project_views_dir, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)

    print(f'Project "{name}" created.')
    print(f'  Data: {project_data_dir}')
    print(f'  Views: {project_views_dir}')
    print(f'Tell the LLM what you\'re building.')


def cmd_list():
    """List all projects in data/."""
    if not os.path.isdir(DATA_DIR):
        print('No projects found.')
        return

    projects = sorted([
        d for d in os.listdir(DATA_DIR)
        if os.path.isdir(os.path.join(DATA_DIR, d))
    ])

    if not projects:
        print('No projects found.')
        return

    print('Projects:')
    for p in projects:
        print(f'  - {p}')


def cmd_validate(name):
    """Validate a project by calling validate.py."""
    validate_path = os.path.join(ROOT, '.internal', 'tools', 'validate.py')
    os.execv(sys.executable, [sys.executable, validate_path, name])


def cmd_index(name):
    """Index a project by calling validate.py --index."""
    validate_path = os.path.join(ROOT, '.internal', 'tools', 'validate.py')
    os.execv(sys.executable, [sys.executable, validate_path, name, '--index'])


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(0)

    command = sys.argv[1]

    if command == 'new':
        name = sys.argv[2] if len(sys.argv) > 2 else ''
        cmd_new(name)
    elif command == 'list':
        cmd_list()
    elif command == 'validate':
        if len(sys.argv) < 3:
            print('Usage: python openmind.py validate <project-name>')
            sys.exit(1)
        cmd_validate(sys.argv[2])
    elif command == 'index':
        if len(sys.argv) < 3:
            print('Usage: python openmind.py index <project-name>')
            sys.exit(1)
        cmd_index(sys.argv[2])
    else:
        print(f'Unknown command: {command}')
        print(__doc__)
        sys.exit(1)


if __name__ == '__main__':
    main()
