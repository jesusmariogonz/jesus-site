#!/usr/bin/env python3
"""Verifica la cadena de hashes de un events.jsonl. Uso: python3 scripts/verify_audit.py ruta/events.jsonl"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from observability.audit import AuditLog
ok, detail = AuditLog.verify(sys.argv[1])
print(("ÍNTEGRO: " if ok else "ALTERADO: ") + detail)
sys.exit(0 if ok else 1)
