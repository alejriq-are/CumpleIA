"""RUT chileno: normalización y dígito verificador (módulo 11)."""

import re

_CLEAN = re.compile(r"[.\s]")


def normalize_rut(raw: str) -> str | None:
    """Devuelve «cuerpo-DV» (sin puntos, DV en mayúscula) o None si no es un RUT válido."""
    if not isinstance(raw, str):
        return None
    text = _CLEAN.sub("", raw).upper()
    if "-" in text:
        body, _, dv = text.partition("-")
    else:
        body, dv = text[:-1], text[-1:]
    if not re.fullmatch(r"[0-9]{7,8}", body) or not re.fullmatch(r"[0-9K]", dv):
        return None
    return f"{body}-{dv}" if check_digit(body) == dv else None


def check_digit(body: str) -> str:
    total = 0
    for factor, digit in zip((2, 3, 4, 5, 6, 7) * 2, reversed(body), strict=False):
        total += int(digit) * factor
    rest = 11 - total % 11
    return "0" if rest == 11 else "K" if rest == 10 else str(rest)
