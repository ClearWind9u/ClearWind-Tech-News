"""Tests for deps.py. Run: python -m unittest discover -s .agents/skills/architecture/scripts -p "test_*.py" """
import os
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import deps  # noqa: E402


def make_tree(root, files):
    for rel, content in files.items():
        path = os.path.join(root, *rel.split("/"))
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(content)


class JsResolutionTest(unittest.TestCase):
    def test_resolves_relative_imports_with_extensions_and_index(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {
                "src/app.ts": "import { a } from './lib/a'\nimport b from \"./b\";\nconst c = require('./c.js')\nimport('./lazy')\n",
                "src/lib/a.ts": "export const a = 1\n",
                "src/b.tsx": "export default 1\n",
                "src/c.js": "module.exports = 1\n",
                "src/lazy/index.js": "export default 1\n",
            })
            graph = deps.build_graph(root)
            self.assertEqual(
                sorted(graph["src/app.ts"]),
                ["src/b.tsx", "src/c.js", "src/lazy/index.js", "src/lib/a.ts"],
            )

    def test_ignores_packages_and_node_modules(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {
                "index.js": "import React from 'react'\nimport x from './x'\n",
                "x.js": "",
                "node_modules/pkg/index.js": "import y from './y'\n",
            })
            graph = deps.build_graph(root)
            self.assertEqual(graph["index.js"], {"x.js"})
            self.assertNotIn("node_modules/pkg/index.js", graph)

    def test_handles_reexports_and_multiline_imports(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {
                "index.ts": "export * from './a'\nimport {\n  b,\n  c,\n} from './b'\n",
                "a.ts": "",
                "b.ts": "",
            })
            self.assertEqual(deps.build_graph(root)["index.ts"], {"a.ts", "b.ts"})


class EsmTypescriptTest(unittest.TestCase):
    def test_js_specifier_resolves_to_ts_source(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {"a.ts": "import { b } from './b.js'\n", "b.ts": "import { a } from './a.js'\n"})
            graph = deps.build_graph(root)
            self.assertEqual(graph["a.ts"], {"b.ts"})
            self.assertEqual(len(deps.find_cycles(graph)), 1)

    def test_cli_prints_non_ascii_file_names_when_piped(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {"đăng-nhập.ts": "import './b'\n", "b.ts": "import './đăng-nhập'\n"})
            script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "deps.py")
            out = subprocess.run([sys.executable, "-I", script, root], capture_output=True)
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertIn("đăng-nhập.ts", out.stdout.decode("utf-8"))


class PythonResolutionTest(unittest.TestCase):
    def test_resolves_absolute_relative_and_submodule_imports(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {
                "app/__init__.py": "",
                "app/main.py": "import os\nfrom app.services import billing\nfrom .models import User\nimport app.util as u\n",
                "app/models.py": "",
                "app/util.py": "",
                "app/services/__init__.py": "",
                "app/services/billing.py": "from ..models import User\n",
            })
            graph = deps.build_graph(root)
            self.assertEqual(
                sorted(graph["app/main.py"]),
                ["app/models.py", "app/services/billing.py", "app/util.py"],
            )
            self.assertEqual(graph["app/services/billing.py"], {"app/models.py"})

    def test_parenthesized_multiline_from_import_does_not_swallow_next_line(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {
                "pkg/__init__.py": "",
                "pkg/a.py": "from pkg import (\n    b,\n    c as see,\n)\nfrom pkg.d import thing\n",
                "pkg/b.py": "",
                "pkg/c.py": "",
                "pkg/d.py": "",
            })
            self.assertEqual(deps.build_graph(root)["pkg/a.py"], {"pkg/b.py", "pkg/c.py", "pkg/d.py"})


class CycleTest(unittest.TestCase):
    def test_finds_cycles_and_ignores_acyclic_parts(self):
        graph = {"a": {"b"}, "b": {"c"}, "c": {"a"}, "d": {"a"}, "e": {"e"}}
        cycles = sorted(sorted(c) for c in deps.find_cycles(graph))
        self.assertEqual(cycles, [["a", "b", "c"], ["e"]])

    def test_no_cycles(self):
        self.assertEqual(deps.find_cycles({"a": {"b"}, "b": set()}), [])


class MermaidTest(unittest.TestCase):
    def test_mermaid_uses_safe_ids_and_quoted_labels(self):
        text = deps.to_mermaid({"src/a-b.ts": {"src/c.ts"}, "src/c.ts": set()}, max_edges=10)
        self.assertTrue(text.startswith("graph LR"))
        self.assertIn('["src/a-b.ts"]', text)
        self.assertIn("-->", text)
        self.assertNotIn("src/a-b.ts -->", text)

    def test_mermaid_respects_max_edges(self):
        graph = {f"m{i}": {f"m{i + 1}"} for i in range(10)}
        self.assertEqual(deps.to_mermaid(graph, max_edges=3).count("-->"), 3)


class CliTest(unittest.TestCase):
    def test_cli_reports_cycle_and_exit_code_zero(self):
        with tempfile.TemporaryDirectory() as root:
            make_tree(root, {"a.js": "import './b'\n", "b.js": "import './a'\n"})
            script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "deps.py")
            out = subprocess.run([sys.executable, "-I", script, root], capture_output=True, text=True)
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertIn("Cycles: 1", out.stdout)
            self.assertIn("a.js -> b.js", out.stdout)

    def test_cli_fails_on_missing_dir(self):
        script = os.path.join(os.path.dirname(os.path.abspath(__file__)), "deps.py")
        out = subprocess.run([sys.executable, "-I", script, "does-not-exist-xyz"], capture_output=True, text=True)
        self.assertEqual(out.returncode, 2)


if __name__ == "__main__":
    unittest.main()
