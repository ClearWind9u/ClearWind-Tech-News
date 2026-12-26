#!/usr/bin/env python3
"""Internal dependency graph for JS/TS and Python projects (stdlib only).

Usage: python deps.py <dir> [--mermaid out.md] [--max-edges 80]
Only edges between files inside <dir> are reported (packages are ignored).
JS/TS: relative specifiers only (path aliases like '@/x' are not resolved).
"""
import argparse
import os
import re
import sys

IGNORED_DIRS = {
    "node_modules", ".git", "dist", "build", "out", ".next", ".nuxt", ".svelte-kit",
    "coverage", ".venv", "venv", "env", "__pycache__", "vendor", ".turbo", ".cache",
}
JS_EXTS = (".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte")
PY_EXTS = (".py",)

JS_PATTERNS = [
    re.compile(r"""\bfrom\s*['"]([^'"]+)['"]"""),                # import/export ... from 'x'
    re.compile(r"""^\s*import\s*['"]([^'"]+)['"]""", re.M),      # import 'x'
    re.compile(r"""\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)"""),   # require('x')
    re.compile(r"""\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)"""),    # import('x')
]
PY_IMPORT = re.compile(r"^\s*import\s+([\w\.]+(?:\s+as\s+\w+)?(?:\s*,\s*[\w\.]+(?:\s+as\s+\w+)?)*)", re.M)
PY_FROM = re.compile(r"^[ \t]*from[ \t]+(\.*)([\w\.]*)[ \t]+import[ \t]+(\([^)]*\)|[\w \t,\*]+)", re.M)


def _rel(root, path):
    return os.path.relpath(path, root).replace(os.sep, "/")


def _source_files(root):
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = [d for d in dirnames if d not in IGNORED_DIRS]
        for name in filenames:
            if name.endswith(JS_EXTS + PY_EXTS):
                yield os.path.join(dirpath, name)


def _read(path):
    try:
        with open(path, encoding="utf-8", errors="ignore") as fh:
            return fh.read()
    except OSError:
        return ""


def _resolve_js(base_dir, spec):
    if not spec.startswith("."):
        return None
    target = os.path.normpath(os.path.join(base_dir, spec))
    candidates = [target] + [target + ext for ext in JS_EXTS]
    stem, ext = os.path.splitext(target)
    if ext in (".js", ".jsx", ".mjs", ".cjs"):  # TS NodeNext/ESM: './a.js' points at a.ts
        candidates += [stem + ts for ts in (".ts", ".tsx", ".mts", ".cts")]
    candidates += [os.path.join(target, "index" + ext) for ext in JS_EXTS]
    for cand in candidates:
        if os.path.isfile(cand):
            return cand
    return None


def _py_module_file(base, dotted):
    parts = [p for p in dotted.split(".") if p]
    path = os.path.join(base, *parts) if parts else base
    if parts and os.path.isfile(path + ".py"):
        return path + ".py"
    init = os.path.join(path, "__init__.py")
    return init if os.path.isfile(init) else None


def _py_targets(root, path, text):
    roots = [root] + [os.path.join(root, d) for d in ("src", "app") if os.path.isdir(os.path.join(root, d))]
    found = set()

    def absolute(dotted):
        for base in roots:
            hit = _py_module_file(base, dotted)
            if hit:
                return hit
        return None

    for match in PY_IMPORT.finditer(text):
        for item in match.group(1).split(","):
            hit = absolute(item.split(" as ")[0].strip())
            if hit:
                found.add(hit)

    for dots, module, names in PY_FROM.findall(text):
        if dots:
            base = os.path.dirname(path)
            for _ in range(len(dots) - 1):
                base = os.path.dirname(base)
            resolve = lambda dotted, b=base: _py_module_file(b, dotted)  # noqa: E731
        else:
            resolve = absolute
        for name in (n.split()[0] for n in names.strip("()").split(",") if n.strip()):
            if name != "*":
                sub = resolve(f"{module}.{name}" if module else name)
                if sub:
                    found.add(sub)
                    continue
            if module:
                hit = resolve(module)
                if hit:
                    found.add(hit)
    found.discard(path)
    return found


def build_graph(root):
    """Return {relative_file: set(relative_files_it_imports)} for files under root."""
    root = os.path.abspath(root)
    graph = {}
    for path in _source_files(root):
        text = _read(path)
        targets = set()
        if path.endswith(JS_EXTS):
            base_dir = os.path.dirname(path)
            for pattern in JS_PATTERNS:
                for spec in pattern.findall(text):
                    hit = _resolve_js(base_dir, spec)
                    if hit and hit != path:
                        targets.add(hit)
        else:
            targets = _py_targets(root, path, text)
        graph[_rel(root, path)] = {_rel(root, t) for t in targets}
    return graph


def find_cycles(graph):
    """Strongly connected components with >1 node, or a self-loop (iterative Tarjan)."""
    index, low, on_stack, stack, result = {}, {}, set(), [], []
    counter = 0
    nodes = set(graph) | {t for ts in graph.values() for t in ts}
    for start in sorted(nodes):
        if start in index:
            continue
        work = [(start, iter(sorted(graph.get(start, ()))))]
        index[start] = low[start] = counter
        counter += 1
        stack.append(start)
        on_stack.add(start)
        while work:
            node, children = work[-1]
            child = next(children, None)
            if child is not None:
                if child not in index:
                    index[child] = low[child] = counter
                    counter += 1
                    stack.append(child)
                    on_stack.add(child)
                    work.append((child, iter(sorted(graph.get(child, ())))))
                elif child in on_stack:
                    low[node] = min(low[node], index[child])
                continue
            work.pop()
            if work:
                parent = work[-1][0]
                low[parent] = min(low[parent], low[node])
            if low[node] == index[node]:
                comp = []
                while True:
                    member = stack.pop()
                    on_stack.discard(member)
                    comp.append(member)
                    if member == node:
                        break
                if len(comp) > 1 or node in graph.get(node, ()):
                    result.append(sorted(comp))
    return result


def to_mermaid(graph, max_edges=80):
    ids = {}

    def node_id(name):
        if name not in ids:
            ids[name] = f"n{len(ids)}"
        return ids[name]

    lines = ["graph LR"]
    edges = [(s, t) for s in sorted(graph) for t in sorted(graph[s])]
    for src, dst in edges[:max_edges]:
        lines.append(f'    {node_id(src)}["{src}"] --> {node_id(dst)}["{dst}"]')
    if len(edges) > max_edges:
        lines.append(f"    %% {len(edges) - max_edges} more edges omitted (raise --max-edges)")
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Internal dependency graph + cycle finder")
    parser.add_argument("dir")
    parser.add_argument("--mermaid", metavar="FILE", help="write a Mermaid diagram to FILE")
    parser.add_argument("--max-edges", type=int, default=80)
    parser.add_argument("--top", type=int, default=10)
    args = parser.parse_args(argv)

    if not os.path.isdir(args.dir):
        print(f"error: not a directory: {args.dir}", file=sys.stderr)
        return 2

    graph = build_graph(args.dir)
    edge_count = sum(len(t) for t in graph.values())
    fan_in = {}
    for targets in graph.values():
        for t in targets:
            fan_in[t] = fan_in.get(t, 0) + 1
    cycles = find_cycles(graph)

    print(f"Files: {len(graph)}  Internal edges: {edge_count}")
    print(f"Cycles: {len(cycles)}")
    for comp in cycles:
        print("  " + " -> ".join(comp + [comp[0]]))
    print(f"Most depended-on (fan-in, top {args.top}):")
    for name, n in sorted(fan_in.items(), key=lambda kv: (-kv[1], kv[0]))[: args.top]:
        print(f"  {n:4d}  {name}")
    print(f"Most dependent (fan-out, top {args.top}):")
    for name, ts in sorted(graph.items(), key=lambda kv: (-len(kv[1]), kv[0]))[: args.top]:
        if ts:
            print(f"  {len(ts):4d}  {name}")

    if args.mermaid:
        with open(args.mermaid, "w", encoding="utf-8") as fh:
            fh.write("```mermaid\n" + to_mermaid(graph, args.max_edges) + "\n```\n")
        print(f"Mermaid diagram written to {args.mermaid}")
    return 0


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main())
