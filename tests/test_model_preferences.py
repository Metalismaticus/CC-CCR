"""Offline checks: preference resolution must not claim runtime application."""
import contextlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location('model_preferences', ROOT/'plugins/orchestrator/scripts/model_preferences.py')
PREFS = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(PREFS)


class ModelPreferencesTests(unittest.TestCase):
    @contextlib.contextmanager
    def temporary_folder(self):
        temporary = tempfile.TemporaryDirectory(prefix='model-pref-test-', dir=ROOT/'tests')
        folder = Path(temporary.name).resolve()
        boundary = (ROOT/'tests').resolve()
        self.assertTrue(folder.is_relative_to(boundary))
        try:
            yield folder
        finally:
            self.assertTrue(folder.is_relative_to(boundary))
            temporary.cleanup()

    def config(self, **changes):
        data = PREFS.defaults()
        data['roles'].update(changes)
        return data

    def test_arbitrary_provider_selectors_resolve_by_role(self):
        data = self.config(main='provider-a/model-v2', implementation='provider-b,coder-7',
                           research='deployment:reader-v3', review='team/reviewer[large]')
        for role, model in data['roles'].items():
            result = PREFS.selection(data, role)
            self.assertEqual(result['requested_model'], model)
            self.assertEqual(result['runtime_application'], 'unverified')

    def test_same_model_for_every_role(self):
        data = {'schema_version': 1, 'roles': dict.fromkeys(PREFS.ROLES, 'provider/shared-v2')}
        self.assertEqual({PREFS.selection(data, role)['requested_model'] for role in PREFS.ROLES},
                         {'provider/shared-v2'})

    def test_worker_inherit_does_not_resolve_to_unapplied_main_preference(self):
        data = self.config(main='provider/requested-main')
        result = PREFS.selection(data, 'implementation')
        self.assertEqual(result['selection'], 'inherit')
        self.assertEqual(result['requested_model'], 'inherit')
        self.assertEqual(result['runtime_application'], 'unverified')

    def test_default_objects_are_independent(self):
        first = PREFS.defaults()
        first['roles']['main'] = 'provider/temporary'
        self.assertEqual(PREFS.defaults()['roles']['main'], 'inherit')

    def test_invalid_configs_do_not_silently_fall_back(self):
        cases = [None, {'schema_version': True, 'roles': dict.fromkeys(PREFS.ROLES, 'inherit')},
                 {'schema_version': 2, 'roles': dict.fromkeys(PREFS.ROLES, 'inherit')},
                 {'schema_version': 1, 'roles': {'main': 'inherit'}},
                 {**PREFS.defaults(), 'api_key': 'not-a-model-field'},
                 self.config(extra='unexpected'), self.config(main=''), self.config(main=' surrounding-space '),
                 self.config(main='provider/model\nnext'), self.config(main='provider/\u200bhidden'),
                 self.config(main='https://example.invalid/models')]
        for data in cases:
            with self.subTest(data_type=type(data).__name__), self.assertRaises(ValueError):
                PREFS.validate(data)

    def test_missing_file_defaults_but_validate_requires_file(self):
        with self.temporary_folder() as directory:
            path = Path(directory)/'missing.json'
            data, source = PREFS.load(path)
            self.assertEqual(source, 'defaults')
            self.assertEqual(data, PREFS.defaults())
            with self.assertRaises(ValueError):
                PREFS.load(path, required=True)
            self.assertFalse(path.exists())

    def test_duplicate_fields_and_malformed_json_are_rejected(self):
        with self.temporary_folder() as directory:
            path = Path(directory)/'prefs.json'
            for text in ['{"schema_version":1,"schema_version":1,"roles":{}}',
                         '{"schema_version":1,"roles":{"main":"inherit","main":"provider/x"}}',
                         '{not-json']:
                path.write_text(text, encoding='utf-8')
                with self.assertRaises(ValueError):
                    PREFS.load(path)

    def test_cli_reads_without_mutation_and_labels_unverified(self):
        with self.temporary_folder() as directory:
            path = Path(directory)/'prefs.json'
            raw = json.dumps(self.config(implementation='custom/coder'))
            path.write_text(raw, encoding='utf-8')
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                result = PREFS.main(['select', '--config', str(path), '--role', 'implementation'])
            self.assertEqual(result, 0)
            parsed = json.loads(output.getvalue())
            self.assertEqual(parsed['requested_model'], 'custom/coder')
            self.assertEqual(parsed['runtime_application'], 'unverified')
            self.assertEqual(path.read_text(encoding='utf-8'), raw)

    def test_invalid_input_is_not_echoed_in_cli_error(self):
        with self.temporary_folder() as directory:
            path = Path(directory)/'prefs.json'
            path.write_text('{"private_field":"DO_NOT_ECHO_THIS_INPUT"}', encoding='utf-8')
            output = io.StringIO()
            with contextlib.redirect_stdout(output):
                result = PREFS.main(['validate', '--config', str(path)])
            self.assertEqual(result, 2)
            self.assertNotIn('DO_NOT_ECHO_THIS_INPUT', output.getvalue())
            self.assertFalse(json.loads(output.getvalue())['format_valid'])


if __name__ == '__main__':
    unittest.main()
