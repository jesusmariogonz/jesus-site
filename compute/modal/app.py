"""
AQR — proveedor de cómputo Modal (compute/modal/app.py)
========================================================
Implementación real de la Compute Provider Interface que define
lib/aqr/compute/modal.js en el lado de Next.js. Este archivo está
listo para desplegarse pero NO se despliega automáticamente — no hay
cuenta de Modal configurada todavía (ver docs/aqr/04-compute-provider.md
para los pasos exactos de activación).

Contrato HTTP que implementa (debe calzar con lib/aqr/compute/modal.js):
  POST /submit  body: {"tipo": "backtest"|"training", "payload": {...}}
    -> {"jobId": "<call_id>", "estado": "CORRIENDO"}
  GET  /status?jobId=...
    -> {"jobId", "estado": "CORRIENDO"|"COMPLETADO"|"ERROR",
        "resultado": {...} | null, "error": str | null,
        "duracionMs": int | null, "costoUsd": float}
  POST /cancel  body: {"jobId": "..."}
    -> {"ok": bool}

Autenticación: header "Authorization: Bearer <secreto>", el secreto vive
en un modal.Secret (no en el código ni en el repo) — ver sección de
activación en los docs.

Recursos: CPU únicamente (cpu=1, memory=2048 MB, timeout=600s) — nunca
GPU permanente, acorde al presupuesto del piloto (<= $50/mes).
"""

import os
import time

import modal

image = (
    modal.Image.debian_slim(python_version="3.11")
    .pip_install(
        "fastapi[standard]",
        "pandas",
        "numpy",
        "yfinance",
        "scikit-learn",
        "lightgbm",
    )
    .add_local_python_source("backtest", "training")
)

app = modal.App("aqr-compute", image=image)

# El secreto se crea una sola vez con:
#   modal secret create aqr-webhook-secret AQR_WEBHOOK_SECRET=<valor-largo-aleatorio>
# y ese mismo valor va en Vercel como MODAL_WEBHOOK_SECRET (ver docs/aqr/04-compute-provider.md).
WEBHOOK_SECRET = modal.Secret.from_name("aqr-webhook-secret")


def _autorizado(authorization: str | None) -> bool:
    esperado = os.environ.get("AQR_WEBHOOK_SECRET")
    if not esperado or not authorization:
        return False
    return authorization.removeprefix("Bearer ").strip() == esperado


@app.function(cpu=1, memory=2048, timeout=600)
def run_backtest(payload: dict) -> dict:
    from backtest import ejecutar
    return ejecutar(payload)


@app.function(cpu=1, memory=4096, timeout=1800)
def run_training(payload: dict) -> dict:
    from training import ejecutar
    return ejecutar(payload)


@app.function(secrets=[WEBHOOK_SECRET])
@modal.fastapi_endpoint(method="POST")
def submit(item: dict, authorization: str = None):
    from fastapi import HTTPException

    if not _autorizado(authorization):
        raise HTTPException(status_code=401, detail="No autorizado.")

    tipo = item.get("tipo")
    payload = item.get("payload", {})
    if tipo == "backtest":
        call = run_backtest.spawn(payload)
    elif tipo == "training":
        call = run_training.spawn(payload)
    else:
        raise HTTPException(status_code=400, detail=f"Tipo de job desconocido: {tipo}")

    return {"jobId": call.object_id, "estado": "CORRIENDO"}


@app.function(secrets=[WEBHOOK_SECRET])
@modal.fastapi_endpoint(method="GET")
def status(jobId: str, authorization: str = None):
    from fastapi import HTTPException

    if not _autorizado(authorization):
        raise HTTPException(status_code=401, detail="No autorizado.")

    inicio = time.time()
    fc = modal.FunctionCall.from_id(jobId)
    try:
        resultado = fc.get(timeout=0)
        return {
            "jobId": jobId, "estado": "COMPLETADO", "resultado": resultado,
            "error": None, "duracionMs": int((time.time() - inicio) * 1000),
            "costoUsd": resultado.get("costoUsd", 0) if isinstance(resultado, dict) else 0,
        }
    except TimeoutError:
        return {"jobId": jobId, "estado": "CORRIENDO", "resultado": None, "error": None, "duracionMs": None, "costoUsd": 0}
    except Exception as err:  # el job falló al correr
        return {"jobId": jobId, "estado": "ERROR", "resultado": None, "error": str(err), "duracionMs": None, "costoUsd": 0}


@app.function(secrets=[WEBHOOK_SECRET])
@modal.fastapi_endpoint(method="POST")
def cancel(item: dict, authorization: str = None):
    from fastapi import HTTPException

    if not _autorizado(authorization):
        raise HTTPException(status_code=401, detail="No autorizado.")
    try:
        modal.FunctionCall.from_id(item["jobId"]).cancel()
        return {"ok": True}
    except Exception:
        return {"ok": False}
