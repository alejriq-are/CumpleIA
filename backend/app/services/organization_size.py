"""Tamaño de empresa según los ingresos anuales (Ley N.º 20.416).

Tabla provista por la persona responsable del producto (no se redacta de memoria):
ingresos anuales por ventas, servicios y otras actividades del giro, en UF.

    Microempresa   hasta 2.400 UF
    Pequeña        más de 2.400 y hasta 25.000 UF
    Mediana        más de 25.000 y hasta 100.000 UF
    Gran empresa   más de 100.000 UF

Los valores devueltos son los que ya usa `organizations.size` ("micro", "pequeña",
"mediana", "grande"), así que informes y textos existentes no cambian.
"""

from decimal import Decimal

MICRO_MAX_UF = Decimal("2400")
PEQUENA_MAX_UF = Decimal("25000")
MEDIANA_MAX_UF = Decimal("100000")


def classify_size(annual_sales_uf: Decimal) -> str:
    if annual_sales_uf <= MICRO_MAX_UF:
        return "micro"
    if annual_sales_uf <= PEQUENA_MAX_UF:
        return "pequeña"
    if annual_sales_uf <= MEDIANA_MAX_UF:
        return "mediana"
    return "grande"
