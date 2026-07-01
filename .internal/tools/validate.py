#!/usr/bin/env python3
"""OpenMind validator and relationship indexer.

Usage:
    python validate.py <project>            Validate project JSON structure
    python validate.py <project> --index    Generate _relationships.json
"""

import json
import os
import re
import sys
from collections import defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA_DIR = os.path.join(ROOT, 'data')

ID_PATTERN = re.compile(r'^[a-z0-9_]+$')


def load_json(filepath):
    """Load and return JSON content, or None on error."""
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    except json.JSONDecodeError as e:
        print(f'  ERROR: Invalid JSON in {os.path.basename(filepath)}: {e}')
        return None
    except FileNotFoundError:
        print(f'  ERROR: File not found: {filepath}')
        return None


def resolve_ref(ref_string, all_data):
    """Resolve a $ref string like 'recipes.json#/recipes/0/id'.
    Returns (filename, value) or (None, None) on failure."""
    if '#/' not in ref_string:
        return None, None

    filename, path = ref_string.split('#/', 1)
    if filename not in all_data:
        return None, None

    data = all_data[filename]
    parts = path.split('/')
    current = data
    for part in parts:
        if isinstance(current, list):
            try:
                idx = int(part)
                current = current[idx]
            except (ValueError, IndexError):
                return None, None
        elif isinstance(current, dict):
            current = current.get(part)
        else:
            return None, None
        if current is None:
            return None, None

    return filename, current


def find_refs(obj, path=''):
    """Recursively find all $ref values in an object."""
    refs = []
    if isinstance(obj, dict):
        if '$ref' in obj:
            refs.append((path, obj['$ref']))
        for key, val in obj.items():
            child_path = f'{path}.{key}' if path else key
            refs.extend(find_refs(val, child_path))
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            refs.extend(find_refs(item, f'{path}[{i}]'))
    return refs


def find_ids(obj, path='', ids=None):
    """Recursively find all id fields in an object."""
    if ids is None:
        ids = []
    if isinstance(obj, dict):
        if 'id' in obj:
            ids.append((path + '.id' if path else 'id', obj['id']))
        for key, val in obj.items():
            child_path = f'{path}.{key}' if path else key
            find_ids(val, child_path, ids)
    elif isinstance(obj, list):
        for i, item in enumerate(obj):
            find_ids(item, f'{path}[{i}]', ids)
    return ids


def infer_type(obj):
    """Infer type from id prefix convention (e.g., recipe_123 -> recipe)."""
    if isinstance(obj, dict) and 'id' in obj:
        id_val = obj['id']
        if '_' in id_val:
            return id_val.split('_')[0]
    return None


def validate_project(project_name):
    """Validate all JSON files in a project. Returns True if valid."""
    project_dir = os.path.join(DATA_DIR, project_name)
    if not os.path.isdir(project_dir):
        print(f'Project not found: {project_name}')
        return False

    print(f'Validating project: {project_name}')
    errors = 0
    all_data = {}
    all_ids = defaultdict(list)  # id -> [(file, path)]
    all_refs = []  # (file, path, ref_string)

    # Phase 1: Load all JSON files
    json_files = sorted([
        f for f in os.listdir(project_dir)
        if f.endswith('.json') and f != '_relationships.json'
    ])

    for filename in json_files:
        filepath = os.path.join(project_dir, filename)
        data = load_json(filepath)
        if data is None:
            errors += 1
            continue
        all_data[filename] = data

    # Phase 2: Check IDs and refs
    for filename, data in all_data.items():
        # Check IDs
        ids = find_ids(data)
        seen_ids = set()
        for id_path, id_val in ids:
            if not ID_PATTERN.match(id_val):
                print(f'  ERROR: {filename} {id_path}: ID "{id_val}" does not match ^[a-z0-9_]+$')
                errors += 1
            if id_val in seen_ids:
                print(f'  ERROR: {filename} {id_path}: Duplicate ID "{id_val}"')
                errors += 1
            seen_ids.add(id_val)
            all_ids[id_val].append((filename, id_path))

        # Check refs
        refs = find_refs(data)
        for ref_path, ref_string in refs:
            all_refs.append((filename, ref_path, ref_string))

    # Phase 3: Validate refs resolve
    for filename, ref_path, ref_string in all_refs:
        target_file, target_val = resolve_ref(ref_string, all_data)
        if target_file is None:
            print(f'  ERROR: {filename} {ref_path}: $ref "{ref_string}" target not found')
            errors += 1

    # Phase 4: Check required fields
    for filename, data in all_data.items():
        if isinstance(data, dict) and 'name' not in data:
            # Only warn for project.json
            if filename == 'project.json':
                print(f'  WARNING: {filename}: missing "name" field')

    if errors == 0:
        print('  All checks passed!')
        return True
    else:
        print(f'  {errors} error(s) found.')
        return False


def index_project(project_name):
    """Generate _relationships.json for a project."""
    project_dir = os.path.join(DATA_DIR, project_name)
    if not os.path.isdir(project_dir):
        print(f'Project not found: {project_name}')
        return False

    print(f'Indexing relationships for: {project_name}')

    all_data = {}
    json_files = sorted([
        f for f in os.listdir(project_dir)
        if f.endswith('.json') and f != '_relationships.json'
    ])

    # Load all files
    for filename in json_files:
        filepath = os.path.join(project_dir, filename)
        data = load_json(filepath)
        if data is not None:
            all_data[filename] = data

    # Build relationship index
    refs = {}  # id -> {type, file, referenced_by, references}
    by_type = defaultdict(list)
    by_file = defaultdict(list)

    # Collect all IDs
    for filename, data in all_data.items():
        ids = find_ids(data)
        for id_path, id_val in ids:
            item_type = infer_type(data) or 'unknown'
            # Try to get type from nested context
            if isinstance(data, dict):
                for key in data:
                    if isinstance(data[key], list):
                        for item in data[key]:
                            if isinstance(item, dict) and item.get('id') == id_val:
                                item_type = infer_type(item) or item_type

            refs[id_val] = {
                'type': item_type,
                'file': filename,
                'referenced_by': [],
                'references': []
            }
            by_type[item_type].append(id_val)
            by_file[filename].append(item_type)

    # Collect all $ref usages
    for filename, data in all_data.items():
        found_refs = find_refs(data)
        source_id = None
        # Find the ID of the current file's root object
        if isinstance(data, dict) and 'id' in data:
            source_id = data['id']
        elif isinstance(data, list) and len(data) > 0 and isinstance(data[0], dict) and 'id' in data[0]:
            source_id = data[0]['id']

        for ref_path, ref_string in found_refs:
            target_file, target_val = resolve_ref(ref_string, all_data)
            if target_file and target_val:
                target_id = None
                if isinstance(target_val, dict) and 'id' in target_val:
                    target_id = target_val['id']
                elif isinstance(target_val, str):
                    target_id = target_val

                if target_id and target_id in refs:
                    if source_id and source_id != target_id:
                        if filename not in refs[target_id]['referenced_by']:
                            refs[target_id]['referenced_by'].append(filename)
                        if target_file not in refs.get(source_id, {}).get('references', []):
                            refs.setdefault(source_id, {}).setdefault('references', []).append(target_file)

    # Write _relationships.json
    output = {
        'generated': datetime.now(timezone.utc).isoformat(),
        'project': project_name,
        'refs': refs,
        'by_type': dict(by_type),
        'by_file': dict(by_file)
    }

    out_path = os.path.join(project_dir, '_relationships.json')
    with open(out_path, 'w', encoding='utf-8') as f:
        json.dump(output, f, indent=2)

    print(f'  Written to _relationships.json')
    print(f'  {len(refs)} IDs, {len(by_type)} types, {len(json_files)} files')
    return True


def main():
    if len(sys.argv) < 2:
        print('Usage: python validate.py <project> [--index]')
        sys.exit(1)

    project_name = sys.argv[1]
    index_mode = '--index' in sys.argv

    if index_mode:
        success = index_project(project_name)
    else:
        success = validate_project(project_name)

    sys.exit(0 if success else 1)


if __name__ == '__main__':
    main()
