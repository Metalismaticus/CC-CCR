"""Inspect project-local model preferences; never configure or invoke a provider.

Only model selectors belong here. Runtime availability/application is always
unverified by this read-only helper. Uses the Python standard library only.
"""
import argparse
import json
from pathlib import Path
import re
import sys
import unicodedata

ROLES = ('main', 'implementation', 'research', 'review')
DEFAULT_PATH = Path('.claude/orchestrator-models.local.json')


def defaults():
    return {'schema_version': 1, 'roles': {role: 'inherit' for role in ROLES}}


def validate(data):
    if not isinstance(data, dict) or set(data) != {'schema_version', 'roles'}:
        raise ValueError('Expected only schema_version and roles.')
    if type(data['schema_version']) is not int or data['schema_version'] != 1:
        raise ValueError('Unsupported schema_version; expected integer 1.')
    choices = data['roles']
    if not isinstance(choices, dict) or set(choices) != set(ROLES):
        raise ValueError('Expected exactly main, implementation, research, and review.')
    for role, model in choices.items():
        if (not isinstance(model, str) or not 1 <= len(model) <= 512 or model.strip() != model
                or any(unicodedata.category(c).startswith('C') for c in model)):
            raise ValueError('Each role requires an exact nonempty selector without surrounding whitespace or control characters.')
        if re.search(r'(?i)(?:^sk-(?:ant-api|proj)-|^gh[pousr]_|^github_pat_|^AKIA[A-Z0-9]{16}$|PRIVATE.KEY|https?://)', model):
            raise ValueError('Use a model selector, not a credential or endpoint.')
    return {'schema_version': 1, 'roles': {role: choices[role] for role in ROLES}}


def unique_object(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError('Duplicate JSON fields are not allowed.')
        value[key] = item
    return value


def load(path, required=False):
    try:
        text = path.read_text(encoding='utf-8-sig')
    except FileNotFoundError:
        if required:
            raise ValueError('Configuration file does not exist.') from None
        return defaults(), 'defaults'
    except (OSError, UnicodeError):
        raise ValueError('Cannot read the configuration as UTF-8.') from None
    try:
        data = json.loads(text, object_pairs_hook=unique_object)
    except json.JSONDecodeError:
        raise ValueError('Invalid JSON configuration.') from None
    return validate(data), 'file'


def selection(data, role):
    if role not in ROLES:
        raise ValueError('Unknown role.')
    model = validate(data)['roles'][role]
    return {'role': role, 'requested_model': model,
            'selection': 'inherit' if model == 'inherit' else 'explicit',
            'runtime_application': 'unverified'}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=('show', 'select', 'validate'))
    parser.add_argument('--config', type=Path, default=DEFAULT_PATH)
    parser.add_argument('--role', choices=ROLES)
    args = parser.parse_args(argv)
    if args.action == 'select' and args.role is None:
        parser.error('select requires --role')
    if args.action != 'select' and args.role is not None:
        parser.error('--role is only valid with select')
    try:
        config, source = load(args.config, required=args.action == 'validate')
        if args.action == 'select':
            result = selection(config, args.role)
        else:
            result = {'schema_version': 1, 'roles': config['roles'],
                      'runtime_application': 'unverified'}
        result.update(source=source, format_valid=True)
        print(json.dumps(result, ensure_ascii=False))
        return 0
    except ValueError as error:
        print(json.dumps({'format_valid': False, 'error': str(error)}))
        return 2


if __name__ == '__main__':
    sys.exit(main())
