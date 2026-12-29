#!/usr/bin/env python3
"""Parse BASE DE DATOS 2026.xlsm → JSON (stdout). No PII is written to the repo."""
from __future__ import annotations

import json
import sys
from datetime import date, datetime

import openpyxl


def cell_str(v) -> str | None:
    if v is None:
        return None
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v).strip() or None


def cell_num(v) -> float:
    if v is None or v == "":
        return 0
    try:
        return float(v)
    except (TypeError, ValueError):
        return 0


def iso_date(v) -> str | None:
    if isinstance(v, datetime):
        return v.date().isoformat()
    if isinstance(v, date):
        return v.isoformat()
    return None


def parse(path: str) -> dict:
    wb = openpyxl.load_workbook(path, data_only=True, read_only=True)

    procesos = []
    ws = wb["Base de Datos"]
    for i, row in enumerate(ws.iter_rows(values_only=True), 1):
        if i == 1:
            continue
        if not any(c is not None and c != "" for c in row[:12]):
            continue
        nombre = cell_str(row[2]) or ""
        apellidos = cell_str(row[3]) or ""
        procesos.append(
            {
                "carpeta": int(row[0]) if isinstance(row[0], (int, float)) else None,
                "numero": cell_str(row[1]) or "",
                "nombre": nombre,
                "apellidos": apellidos,
                "cedula": cell_str(row[4]) or "",
                "correo": cell_str(row[5]),
                "telefono": cell_str(row[6]),
                "direccion": cell_str(row[7]),
                "barrio": cell_str(row[8]),
                "clase": cell_str(row[9]),
                "valor": cell_num(row[10]),
                "estadoCaso": (cell_str(row[11]) or "ACTIVO").upper(),
                "comisionista": " ".join(
                    p for p in [cell_str(row[12]), cell_str(row[13])] if p
                )
                or None,
                "comision": cell_num(row[14]),
            }
        )

    abonos = []
    ws = wb["Abonos"]
    for i, row in enumerate(ws.iter_rows(values_only=True), 1):
        if i == 1:
            continue
        if not any(c is not None and c != "" for c in row[:8]):
            continue
        rec = row[6]
        if rec is None:
            numero = ""
        elif isinstance(rec, float) and rec.is_integer():
            numero = str(int(rec))
        else:
            numero = str(rec).strip()
        nombre = " ".join(
            p for p in [cell_str(row[1]), cell_str(row[2])] if p
        )
        abonos.append(
            {
                "proceso": cell_str(row[0]) or "",
                "cedula": cell_str(row[3]) or "",
                "valorProceso": cell_num(row[4]),
                "fecha": iso_date(row[5]),
                "numeroRecibo": numero,
                "valorAbono": cell_num(row[7]),
                "nombre": nombre,
            }
        )

    return {"procesos": procesos, "abonos": abonos}


def main() -> None:
    if len(sys.argv) < 2:
        print("usage: cargar-excel-oficina.py <xlsm>", file=sys.stderr)
        sys.exit(2)
    data = parse(sys.argv[1])
    json.dump(data, sys.stdout, ensure_ascii=False)


if __name__ == "__main__":
    main()
