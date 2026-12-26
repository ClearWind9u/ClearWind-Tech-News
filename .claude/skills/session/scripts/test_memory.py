"""Tests for memory.py. Run: python -m unittest discover -s .agents/skills/session/scripts -p "test_*.py" """
import json
import os
import subprocess
import sys
import tempfile
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import memory  # noqa: E402

SCRIPT = os.path.join(HERE, "memory.py")


def run(root, *args):
    return subprocess.run(
        [sys.executable, "-I", SCRIPT, "--root", root, *args],
        capture_output=True, text=True, encoding="utf-8",
    )


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


class InitTest(unittest.TestCase):
    def test_init_creates_skeleton_and_never_overwrites(self):
        with tempfile.TemporaryDirectory() as root:
            self.assertEqual(run(root, "init").returncode, 0)
            state = os.path.join(root, "docs", "ai", "STATE.md")
            self.assertTrue(os.path.isfile(state))
            self.assertTrue(os.path.isfile(os.path.join(root, "docs", "ai", "DECISIONS.md")))
            with open(state, "w", encoding="utf-8") as fh:
                fh.write("my state")
            run(root, "init")
            self.assertEqual(read(state), "my state")


class LogTest(unittest.TestCase):
    def test_log_appends_timestamped_entry_to_monthly_file(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            out = run(root, "log", "verify", "npm test -> 42 passed")
            self.assertEqual(out.returncode, 0, out.stderr)
            run(root, "log", "change", "edited src/a.ts")
            files = os.listdir(os.path.join(root, "docs", "ai", "log"))
            self.assertEqual(len(files), 1)
            self.assertRegex(files[0], r"^\d{4}-\d{2}\.md$")
            text = read(os.path.join(root, "docs", "ai", "log", files[0]))
            self.assertRegex(text, r"- \d{4}-\d{2}-\d{2} \d{2}:\d{2} \[verify\] npm test -> 42 passed")
            self.assertLess(text.index("[verify]"), text.index("[change]"))

    def test_log_rejects_unknown_type(self):
        with tempfile.TemporaryDirectory() as root:
            self.assertNotEqual(run(root, "log", "gossip", "x").returncode, 0)

    def test_log_works_without_init(self):
        with tempfile.TemporaryDirectory() as root:
            self.assertEqual(run(root, "log", "note", "first").returncode, 0)


class RedactionTest(unittest.TestCase):
    def test_redacts_common_secret_shapes(self):
        cases = [
            "API_KEY=sk-abcdefghijklmnopqrstuv",
            "password: hunter2hunter2",
            "Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig",
            "token=ghp_1234567890abcdefghijklmnopqrstuvwxyz",
            "postgres://user:s3cretpass@db:5432/app",
        ]
        for text in cases:
            redacted = memory.redact(text)
            self.assertIn("<REDACTED>", redacted, text)
        self.assertNotIn("hunter2hunter2", memory.redact(cases[1]))
        self.assertNotIn("s3cretpass", memory.redact(cases[4]))

    def test_leaves_normal_text_alone(self):
        text = "Ran pytest: 12 passed; updated tokenizer.py and password_reset view"
        self.assertEqual(memory.redact(text), text)

    def test_redacts_more_secret_shapes(self):
        cases = {
            '{"password": "hunter2x"}': "hunter2x",
            'password = "hunter two"': "two",
            "STRIPE=sk_live_51Habcdefghijklmnop": "sk_live_51Habcdefghijklmnop",
            "slack xoxb-1234567890-abcdefghij": "xoxb-1234567890-abcdefghij",
            "key AIzaSyA1234567890abcdefghijklmnopqrstuv": "AIzaSyA1234567890abcdefghijklmnopqrstuv",
            "Authorization: Basic dXNlcjpwYXNzd29yZA==": "dXNlcjpwYXNzd29yZA==",
        }
        for text, secret in cases.items():
            self.assertNotIn(secret, memory.redact(text), text)

    def test_does_not_mangle_normal_engineering_text(self):
        for text in [
            "added basic validation and basic tests",
            "bearer token flow done",
            "token: refresh rotation implemented",
            "max_tokens=4096",
            "TOKEN_TTL=3600",
            "Task 2: tokenizer: done",
            "secretary: fixed",
            "pwd: /home/x",
            "https://registry.npmjs.org:443/@scope/pkg",
        ]:
            self.assertEqual(memory.redact(text), text)

    def test_assignment_form_is_always_redacted(self):
        for text, secret in {
            "password=letmein": "letmein",
            "DB_PASSWORD=P@ss w0rd": "P@ss",
            "API_KEY=abcdefghijklmnopqrst": "abcdefghijklmnopqrst",
            "Authorization: Bearer abcdefghijklmnopqrstuv": "abcdefghijklmnopqrstuv",
            "redis://:s3cret@host:6379": "s3cret",
        }.items():
            self.assertNotIn(secret, memory.redact(text), text)

    def test_prose_with_punctuation_is_kept(self):
        for text in ["token: rotation.", "fixed secret: handling, tests pass", "csrf token: per-session now"]:
            self.assertEqual(memory.redact(text), text)

    def test_log_entry_is_redacted_on_disk(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "log", "note", "set SECRET=abc123def456ghi")
            log_dir = os.path.join(root, "docs", "ai", "log")
            text = read(os.path.join(log_dir, os.listdir(log_dir)[0]))
            self.assertNotIn("abc123def456ghi", text)


class DecideTest(unittest.TestCase):
    def test_decisions_get_sequential_ids_and_are_logged(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            first = run(root, "decide", "Use Postgres", "--why", "relational data", "--cost", "migration later")
            second = run(root, "decide", "Keyset pagination", "--why", "large tables")
            self.assertIn("D-001", first.stdout)
            self.assertIn("D-002", second.stdout)
            text = read(os.path.join(root, "docs", "ai", "DECISIONS.md"))
            self.assertIn("| D-001 |", text)
            self.assertIn("Use Postgres", text)
            self.assertIn("relational data", text)
            log_dir = os.path.join(root, "docs", "ai", "log")
            self.assertIn("[decision] D-002 Keyset pagination", read(os.path.join(log_dir, os.listdir(log_dir)[0])))

    def test_pipe_characters_do_not_break_the_table(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "decide", "A | B", "--why", "x|y")
            row = [l for l in read(os.path.join(root, "docs", "ai", "DECISIONS.md")).splitlines() if "D-001" in l][0]
            self.assertEqual(row.count(" | "), 5)


class ShowAndHookTest(unittest.TestCase):
    def test_show_prints_state_and_recent_log(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            for i in range(15):
                run(root, "log", "note", f"entry {i}")
            out = run(root, "show", "--tail", "3").stdout
            self.assertIn("STATE.md", out)
            self.assertIn("entry 14", out)
            self.assertNotIn("entry 11", out)

    def test_hook_emits_session_start_json_with_state(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            out = run(root, "hook")
            self.assertEqual(out.returncode, 0, out.stderr)
            payload = json.loads(out.stdout)
            ctx = payload["hookSpecificOutput"]
            self.assertEqual(ctx["hookEventName"], "SessionStart")
            self.assertIn("STATE.md", ctx["additionalContext"])

    def test_hook_without_memory_is_silent_success(self):
        with tempfile.TemporaryDirectory() as root:
            out = run(root, "hook")
            self.assertEqual(out.returncode, 0)
            self.assertEqual(out.stdout.strip(), "")

    def test_hook_survives_non_utf8_state(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            with open(os.path.join(root, "docs", "ai", "STATE.md"), "w", encoding="utf-16") as fh:
                fh.write("# Trạng thái\nNext step: viết test")
            out = run(root, "hook")
            self.assertEqual(out.returncode, 0, out.stderr)
            self.assertIn("hookSpecificOutput", json.loads(out.stdout))
            self.assertEqual(run(root, "show").returncode, 0)

    def test_hook_includes_git_working_tree(self):
        with tempfile.TemporaryDirectory() as root:
            subprocess.run(["git", "init", "-q", root], check=True)
            run(root, "init")
            with open(os.path.join(root, "work.txt"), "w") as fh:
                fh.write("x")
            ctx = json.loads(run(root, "hook").stdout)["hookSpecificOutput"]["additionalContext"]
            self.assertIn("git status", ctx)
            self.assertIn("work.txt", ctx)

    def test_long_log_entries_are_capped(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "log", "verify", "x" * 5000)
            log_dir = os.path.join(root, "docs", "ai", "log")
            line = [l for l in read(os.path.join(log_dir, os.listdir(log_dir)[0])).splitlines() if "[verify]" in l][0]
            self.assertLess(len(line), 400)

    def test_precompact_does_nothing_without_memory(self):
        with tempfile.TemporaryDirectory() as root:
            self.assertEqual(run(root, "precompact").returncode, 0)
            self.assertFalse(os.path.exists(os.path.join(root, "docs")))

    def test_precompact_logs_when_initialized(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            run(root, "precompact")
            self.assertIn("compaction", run(root, "show").stdout)

    def test_hook_truncates_huge_state(self):
        with tempfile.TemporaryDirectory() as root:
            run(root, "init")
            with open(os.path.join(root, "docs", "ai", "STATE.md"), "w", encoding="utf-8") as fh:
                fh.write("x" * 50000)
            ctx = json.loads(run(root, "hook").stdout)["hookSpecificOutput"]["additionalContext"]
            self.assertLess(len(ctx), 12000)
            self.assertIn("truncated", ctx)


if __name__ == "__main__":
    unittest.main()
