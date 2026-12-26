"""Ejecución restringida de código escrito por un modelo, SOLO para calificar (nunca para los agentes).

Capas: (1) lista blanca de sintaxis por AST (sin import, clases, with, try, atributos con guion bajo, etc.),
(2) builtins mínimos, (3) subproceso aislado (`python -I`) con límites de CPU y memoria y tiempo máximo,
(4) directorio temporal vacío y entorno limpio. No es una garantía absoluta de aislamiento (ver docs/SECURITY.md):
el código a calificar es una función corta y se revisa por AST antes de ejecutarlo.
"""
import ast
import json
import os
import subprocess
import sys
import tempfile

_OK_NODES = (ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.Return, ast.If, ast.For, ast.While, ast.Assign,
             ast.AugAssign, ast.AnnAssign, ast.Expr, ast.BinOp, ast.UnaryOp, ast.BoolOp, ast.Compare, ast.Call, ast.Attribute,
             ast.Subscript, ast.Slice, ast.List, ast.Tuple, ast.Dict, ast.Set, ast.Name, ast.Load, ast.Store, ast.Constant,
             ast.Break, ast.Continue, ast.Pass, ast.IfExp, ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp,
             ast.comprehension, ast.Lambda, ast.keyword, ast.Starred, ast.operator, ast.unaryop, ast.boolop, ast.cmpop)
_OK_CALLS = {"sorted", "max", "min", "len", "range", "list", "tuple", "set", "dict", "enumerate", "zip", "abs", "sum", "isinstance", "int", "float", "str", "reversed", "any", "all", "round"}
_OK_ATTRS = {"append", "extend", "sort", "pop", "insert", "copy", "get", "items", "keys", "values", "add", "index", "count", "join", "split", "strip", "lower", "upper"}


def check_ast(code: str) -> str | None:
    """Devuelve un motivo de rechazo o None si el código es admisible."""
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return f"sintaxis inválida: {e.msg}"
    for n in ast.walk(tree):
        if not isinstance(n, _OK_NODES):
            return f"construcción no permitida: {type(n).__name__}"
        if isinstance(n, ast.Name) and n.id.startswith("__"):
            return "nombre con doble guion bajo"
        if isinstance(n, ast.Attribute) and (n.attr.startswith("_") or n.attr not in _OK_ATTRS):
            return f"atributo no permitido: {n.attr}"
    defined = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
    for n in ast.walk(tree):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id not in _OK_CALLS | defined:
            return f"llamada no permitida: {n.func.id}"
    return None


_RUNNER = r'''
import json, sys, copy, resource
resource.setrlimit(resource.RLIMIT_CPU, (4, 4))
resource.setrlimit(resource.RLIMIT_AS, (512 * 1024 * 1024, 512 * 1024 * 1024))
d = json.loads(sys.stdin.read())
SAFE = {k: __builtins__.__dict__[k] if hasattr(__builtins__, "__dict__") else __builtins__[k]
        for k in ["sorted","max","min","len","range","list","tuple","set","dict","enumerate","zip","abs","sum","isinstance","int","float","str","reversed","any","all","round","bool","print"]}
g = {"__builtins__": SAFE}
exec(compile(d["code"], "<modelo>", "exec"), g)
f = g[d["func"]]
out = []
for args in d["cases"]:
    try:
        out.append({"ok": True, "value": f(*copy.deepcopy(args))})
    except Exception as e:
        out.append({"ok": False, "error": type(e).__name__})
print(json.dumps(out))
'''


def run_function(code: str, func: str, cases: list, timeout: float = 8.0) -> dict:
    """Ejecuta func(*args) para cada caso. Devuelve {"ok": bool, "results": [...]|None, "error": str|None}."""
    why = check_ast(code)
    if why:
        return {"ok": False, "results": None, "error": "rechazado: " + why}
    with tempfile.TemporaryDirectory() as d:
        try:
            p = subprocess.run([sys.executable, "-I", "-c", _RUNNER], input=json.dumps({"code": code, "func": func, "cases": cases}),
                               capture_output=True, text=True, timeout=timeout, cwd=d, env={"PATH": "/usr/bin:/bin"})
        except subprocess.TimeoutExpired:
            return {"ok": False, "results": None, "error": "tiempo excedido"}
    if p.returncode != 0:
        return {"ok": False, "results": None, "error": "falló la ejecución: " + p.stderr.strip()[-200:]}
    try:
        return {"ok": True, "results": json.loads(p.stdout), "error": None}
    except Exception:
        return {"ok": False, "results": None, "error": "salida no interpretable"}
