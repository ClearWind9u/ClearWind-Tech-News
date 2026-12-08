#!/usr/bin/env python3
"""Project memory for agent sessions (stdlib only).

Files (under <root>/docs/ai/):
  STATE.md          living snapshot: goal, active spec/plan, task status, next step, open questions
  DECISIONS.md      append-only decision table (D-001, D-002, ...)
  log/YYYY-MM.md    append-only audit log, one timestamped line per event

Commands:
  init                                  create the skeleton (never overwrites)
  log <type> "<text>"                   append an audit entry (secrets redacted)
  decide "<decision>" --why .. [--cost ..] [--by user|agent]
  show [--tail N]                       print STATE.md + last N log entries
  hook                                  Claude Code SessionStart JSON with the same content
  precompact                            Claude Code PreCompact: log the compaction (only if STATE.md exists)
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import subprocess
import sys

LOG_TYPES = ("start", "change", "verify", "review", "decision", "approval", "risk", "blocker", "handoff", "note")
MAX_CONTEXT_CHARS = 10000

STATE_TEMPLATE = """# Project state
> Living snapshot for the next session. Keep it under ~80 lines; overwrite stale lines, history goes to log/.
Last updated: {now}

## Goal
<one sentence: what we are building and why>

## Active artifacts
- Spec: <docs/specs/...>
- Plan: <docs/plans/...>
- Branch: <name>   Base: <sha>

## Progress
- [ ] <task> — status / commit
Next step: <the exact next action>

## Verification baseline
<command -> result, when>

## Open questions / approvals needed
- <none>

## Risks / do-not-touch
- <none>
"""

DECISIONS_TEMPLATE = """# Decisions (append-only)
Rule: never edit or delete a row; supersede it with a new row.

| ID | Date | Decision | Why | Cost if wrong | By |
|---|---|---|---|---|---|
"""

MAX_ENTRY_CHARS = 300

# key=value / key: value / "key": "value" where the key ENDS with a secret word
# (so tokenizer, max_tokens, TOKEN_TTL, secretary don't match).
_SECRET_KV = re.compile(
    r"""(?i)\b([\w-]*(?:password|passwd|secret|token|api[_-]?key|access[_-]?key|private[_-]?key))\b"""
    r"""(["']?\s*[:=]\s*)("[^"]*"|'[^']*'|\S+)""")


def _kv_repl(match):
    sep, value = match.group(2), match.group(3)
    quoted = len(value) >= 2 and value[0] in "\"'" and value[-1] == value[0]
    # KEY=value (env/CLI) and "key": value (JSON) are always secrets.
    # "key: value" is often prose ("token: rotation."), so it needs a secret-looking value.
    assignment = "=" in sep or sep[:1] in "\"'"
    core = value.rstrip(".,;:!?)")
    looks_secret = assignment or quoted or (len(core) >= 6 and re.search(r"[\d@#$%^&*+/=]", core))
    return f"{match.group(1)}{sep}<REDACTED>" if looks_secret else match.group(0)


def _auth_repl(match):
    scheme = f"{match.group(2)} " if match.group(2) else ""
    return f"{match.group(1)}{scheme}<REDACTED>"


SECRET_PATTERNS = [
    (re.compile(r"(?i)(--(?:password|passwd|token|secret|api-key)[= ])(\S+)"), r"\1<REDACTED>"),
    (re.compile(r"(?i)\b(bearer|basic)\s+(?=[A-Za-z0-9._~+/-]*\d)[A-Za-z0-9\-._~+/]{12,}=*"), r"\1 <REDACTED>"),
    (re.compile(r"(?i)(authorization\s*:\s*)(?:(bearer|basic|token)\s+)?(?!<REDACTED>)\S+"), _auth_repl),
    (re.compile(r"(?i)\b([a-z][a-z0-9+.-]*://[^:/\s@]*:)([^@\s/]+)(@)"), r"\1<REDACTED>\3"),
    (re.compile(r"\b(?:sk|pk|rk)-[A-Za-z0-9_-]{16,}"), "<REDACTED>"),
    (re.compile(r"\b(?:sk|pk|rk)_(?:live|test)_\w{16,}"), "<REDACTED>"),
    (re.compile(r"\bgh[pousr]_[A-Za-z0-9]{20,}\b"), "<REDACTED>"),
    (re.compile(r"\bxox[abpr]-[\w-]{10,}"), "<REDACTED>"),
    (re.compile(r"\bAIza[\w-]{35}"), "<REDACTED>"),
    (re.compile(r"\bAKIA[0-9A-Z]{16}\b"), "<REDACTED>"),
    (re.compile(r"\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+"), "<REDACTED>"),
]


def redact(text):
    text = _SECRET_KV.sub(_kv_repl, text)
    for pattern, repl in SECRET_PATTERNS:
        text = pattern.sub(repl, text)
    return text


def _read_text(path):
    """Read UTF-8 (with/without BOM) or UTF-16 (PowerShell 5.1 Out-File); never raise on bad bytes."""
    with open(path, "rb") as fh:
        data = fh.read()
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return data.decode("utf-16", errors="replace")
    return data.decode("utf-8-sig", errors="replace")


def _now():
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M")


def _paths(root):
    base = os.path.join(root, "docs", "ai")
    return {
        "base": base,
        "state": os.path.join(base, "STATE.md"),
        "decisions": os.path.join(base, "DECISIONS.md"),
        "log_dir": os.path.join(base, "log"),
    }


def _write_if_missing(path, content):
    if os.path.exists(path):
        return False
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(content)
    return True


def init(root):
    p = _paths(root)
    os.makedirs(p["log_dir"], exist_ok=True)
    created = []
    if _write_if_missing(p["state"], STATE_TEMPLATE.format(now=_now())):
        created.append(p["state"])
    if _write_if_missing(p["decisions"], DECISIONS_TEMPLATE):
        created.append(p["decisions"])
    return created


def append_log(root, kind, text):
    if kind not in LOG_TYPES:
        raise ValueError(f"unknown type '{kind}', use one of: {', '.join(LOG_TYPES)}")
    p = _paths(root)
    os.makedirs(p["log_dir"], exist_ok=True)
    now = _now()
    path = os.path.join(p["log_dir"], now[:7] + ".md")
    _write_if_missing(path, f"# Audit log {now[:7]} (append-only)\n\n")
    line = " ".join(redact(text).split())  # one line per entry
    if len(line) > MAX_ENTRY_CHARS:
        line = line[:MAX_ENTRY_CHARS] + " …[truncated]"
    with open(path, "a", encoding="utf-8", newline="\n") as fh:
        fh.write(f"- {now} [{kind}] {line}\n")
    return path


def _cell(text):
    return " ".join(redact(text or "-").replace("|", "/").split())


def decide(root, decision, why, cost, by):
    p = _paths(root)
    _write_if_missing(p["decisions"], DECISIONS_TEMPLATE)
    ids = [int(n) for n in re.findall(r"^\| D-(\d+) \|", _read_text(p["decisions"]), re.M)]
    did = f"D-{(max(ids) if ids else 0) + 1:03d}"
    row = f"| {did} | {_now()[:10]} | {_cell(decision)} | {_cell(why)} | {_cell(cost)} | {_cell(by)} |\n"
    with open(p["decisions"], "a", encoding="utf-8", newline="\n") as fh:
        fh.write(row)
    append_log(root, "decision", f"{did} {decision}")
    return did


def _recent_log_lines(root, tail):
    files = sorted(glob.glob(os.path.join(_paths(root)["log_dir"], "*.md")))
    lines = []
    for path in reversed(files):
        entries = [l for l in _read_text(path).splitlines() if l.startswith("- ")]
        lines = entries + lines
        if len(lines) >= tail:
            break
    return lines[-tail:] if tail > 0 else []


def summary(root, tail=10):
    p = _paths(root)
    if not os.path.isfile(p["state"]):  # memory is opt-in: no STATE.md, nothing injected
        return ""
    parts = []
    if os.path.isfile(p["state"]):
        state = _read_text(p["state"])
        if len(state) > MAX_CONTEXT_CHARS:
            state = state[:MAX_CONTEXT_CHARS] + "\n...[STATE.md truncated — keep it short]"
        parts.append("=== docs/ai/STATE.md ===\n" + state.strip())
    recent = _recent_log_lines(root, tail)
    if recent:
        parts.append(f"=== last {len(recent)} audit log entries (docs/ai/log/) ===\n" + "\n".join(recent))
    git = _git_status(root)
    if git:
        parts.append("=== git status (work since the last checkpoint may be here) ===\n" + git)
    return "\n\n".join(parts)


def _git_status(root, max_lines=30):
    try:
        out = subprocess.run(["git", "-C", root, "status", "--short", "--branch"],
                             capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=5)
    except (OSError, subprocess.SubprocessError):
        return ""
    if out.returncode != 0:
        return ""
    lines = out.stdout.splitlines()
    more = len(lines) - max_lines
    return "\n".join(lines[:max_lines] + ([f"... {more} more"] if more > 0 else []))


def main(argv=None):
    parser = argparse.ArgumentParser(description="Project memory for agent sessions")
    parser.add_argument("--root", default=os.environ.get("CLAUDE_PROJECT_DIR") or os.getcwd())
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("init")
    p_log = sub.add_parser("log")
    p_log.add_argument("type", choices=LOG_TYPES)
    p_log.add_argument("text")
    p_dec = sub.add_parser("decide")
    p_dec.add_argument("decision")
    p_dec.add_argument("--why", required=True)
    p_dec.add_argument("--cost", default="-")
    p_dec.add_argument("--by", default="agent")
    p_show = sub.add_parser("show")
    p_show.add_argument("--tail", type=int, default=10)
    sub.add_parser("hook")
    sub.add_parser("precompact")
    args = parser.parse_args(argv)
    root = os.path.abspath(args.root)

    if args.cmd == "init":
        created = init(root)
        print("created: " + ", ".join(created) if created else "memory already initialized")
    elif args.cmd == "log":
        print(f"logged to {append_log(root, args.type, args.text)}")
    elif args.cmd == "decide":
        print(f"recorded {decide(root, args.decision, args.why, args.cost, args.by)}")
    elif args.cmd == "show":
        print(summary(root, args.tail) or "no project memory yet (run: memory.py init)")
    elif args.cmd == "precompact":
        if os.path.isfile(_paths(root)["state"]):  # only in projects that opted into memory
            append_log(root, "note", "context compaction - checkpoint STATE.md if not current")
    elif args.cmd == "hook":
        # Must never fail: a crashing hook silently drops the restored context.
        try:
            text = summary(root, 10)
        except Exception as exc:  # noqa: BLE001
            text = f"Project memory unreadable ({exc!r}); read docs/ai/STATE.md manually."
        if text:
            context = ("Project memory restored. Trust these files and `git status` over recollection; "
                       "re-verify before claiming state.\n\n" + text)
            json.dump({"hookSpecificOutput": {"hookEventName": "SessionStart", "additionalContext": context}},
                      sys.stdout, ensure_ascii=False)
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
