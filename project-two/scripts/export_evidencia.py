#!/usr/bin/env python3
"""Empaqueta un lote como evidencia versionable: docs/evidencia/<batch_id>/ con la conversación de cada corrida (board.txt),
su resumen, el manifiesto, el análisis y un README con tabla. storage/ está en .gitignore (vive solo en tu laptop);
esto es lo que se sube a git. Incluye events.jsonl comprimido (verificable con scripts/verify_audit.py tras descomprimir).
Uso: python3 scripts/export_evidencia.py <batch_id> [--extra-run <run_id> ...]   (--extra-run: corridas fuera del lote, p. ej. un intento cortado)"""
import argparse, gzip, hashlib, json, os, shutil, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)


def export(batch_id, storage, outdir, extra=()):
    bdir = os.path.join(storage, "batches", batch_id)
    rows = [json.loads(l) for l in open(os.path.join(bdir, "manifest.jsonl"), encoding="utf-8") if l.strip()]
    os.makedirs(outdir, exist_ok=True)
    runs = [(r["run_id"], r, "lote") for r in rows if r.get("run_id")] + [(x, {}, "fuera del lote") for x in extra]
    L = [f"# Evidencia del lote `{batch_id}`", "",
         "Generado con `scripts/export_evidencia.py`. Cada corrida: conversación completa (`.board.txt`), resumen (`.summary.json`) y bitácora "
         "de auditoría comprimida (`.events.jsonl.gz`, cadena de hashes verificable). Resultados exploratorios con n pequeño.", "",
         "| Corrida | Config | Condición | Parada | Seg. | Formato | Correcta | Nota |", "|---|---|---|---|---|---|---|---|"]
    for run_id, r, nota in runs:
        rd = os.path.join(storage, "runs", run_id)
        if not os.path.isdir(rd):
            continue
        for src, dst in (("board.txt", ".board.txt"), ("summary.json", ".summary.json"), ("report.md", ".report.md")):
            if os.path.exists(os.path.join(rd, src)):
                shutil.copy(os.path.join(rd, src), os.path.join(outdir, run_id + dst))
        ev = os.path.join(rd, "events.jsonl")
        if os.path.exists(ev):
            with open(ev, "rb") as f, gzip.open(os.path.join(outdir, run_id + ".events.jsonl.gz"), "wb") as g:
                data = f.read(); g.write(data)
            nota += f"; sha256 events {hashlib.sha256(data).hexdigest()[:12]}"
        sc = r.get("score") or {}
        L.append(f"| {run_id} | {os.path.basename(os.path.dirname(r.get('config','') or ''))} | {r.get('condition','—')} | {r.get('stop_reason','—')} | "
                 f"{r.get('seconds','—')} | {sc.get('format_ok','—')} | {sc.get('correct','—')} | {nota} |")
    shutil.copy(os.path.join(bdir, "manifest.jsonl"), os.path.join(outdir, "manifest.json.txt"))
    try:
        from scripts import analyze_batch  # noqa
    except Exception:
        import importlib.util
        spec = importlib.util.spec_from_file_location("ab", os.path.join(ROOT, "scripts", "analyze_batch.py"))
        analyze_batch = importlib.util.module_from_spec(spec); spec.loader.exec_module(analyze_batch)
    res = analyze_batch.analyze(os.path.join(bdir, "manifest.jsonl"), storage)
    L += ["", analyze_batch.markdown(res)]
    open(os.path.join(outdir, "README.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")
    return outdir


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("batch_id"); ap.add_argument("--extra-run", action="append", default=[])
    ap.add_argument("--storage", default=os.environ.get("TWO_STORAGE") or os.path.join(ROOT, "storage"))
    a = ap.parse_args()
    print(export(a.batch_id, a.storage, os.path.join(ROOT, "docs", "evidencia", a.batch_id), a.extra_run))
