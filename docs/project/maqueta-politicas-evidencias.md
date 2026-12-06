# Maqueta de Políticas y referencias normativas y Carpeta de evidencias (M1/M2)

Estado: **vista previa de solo lectura** dentro del espacio conectado. No existe API, base de
datos ni lógica de estos módulos: todo el contenido es ficticio, está en memoria y no se guarda.

## Origen

- Contrato técnico del 12-nov-2026: `docs/project/modulos-ab/Contrato_tecnico_Politicas_y_Evidencias_2026-11-12.pdf`.
- Maqueta HTML aislada: `docs/project/modulos-ab/CumpleIA-Prototipo-integral-con-modulos-A-B.html`
  (ábrela en el navegador; no usa servidor).
- Decisión D3 (5-dic-2026): se portan a la app como vista previa con cinta fija «MAQUETA».
  Decisión D4: la app queda como está y el contrato se adapta a ella.

## Dónde está en la app

- Menú «Próximas funciones» → **Políticas y referencias normativas** (Maqueta) y **Carpeta de evidencias** (Maqueta).
  El panel principal las ofrece con «Ver maqueta →». La maqueta de navegación aislada
  (`NavigationPrototype`) sigue mostrando «Próximamente».
- Políticas: Referencias normativas · Plantillas · Mis políticas · Historial y descargas.
- Evidencias: Resumen · Evidencias · Paquetes de exportación · Bitácora e integridad.
- Código: `frontend/components/navigation/{PoliciesPreview,EvidencePreview,MaquetaParts}.tsx`;
  datos ficticios en `frontend/lib/maqueta/modulos-ab-data.ts` (extraídos de la maqueta HTML).

## Reglas de la vista previa

- Ningún botón escribe, carga, revisa, decide, exporta ni verifica. Las huellas y la cadena de la
  bitácora son de ejemplo («Cadena íntegra (ejemplo)»).
- Cinta fija «MAQUETA · no guarda datos · contenido ficticio y por verificar» al pie del área de
  trabajo, y avisos «Esto no acredita cumplimiento» y «No cargue documentos reales».
- Los resúmenes del catálogo son «Por verificar»: ningún texto sin verificación humana se muestra
  como «Vigente» (RF-POL-03). El Decreto 662 y las instrucciones de la Agencia siguen sin verificar.

## Cambios al contrato para adaptarlo a la app (D4)

1. **Facultades.** El contrato dice que revisar y decidir son facultades globales de la
   organización. La app las maneja por expediente y documento («funciones»). Para Políticas y
   Evidencias falta definir la unidad (por política o evidencia, o por organización).
2. **Numeración.** El contrato y el glosario usan «Registro N»; la app usa «Revisión n.º N» y
   «Decisión n.º N» (la maqueta ya lo hace así).
3. **Vigencia.** El contrato deja abierta la fecha (1-dic-2026 o dic-2027). La usuaria confirmó el
   5-dic-2026 que la entrada en vigencia es el **15-oct-2027** (postergación por Ley 21.855); ya se
   aplicó en README, CLAUDE.md, el enlace del prototipo y los documentos de diseño. Contrastar con el texto oficial BCN.
4. **IA de redacción (RF-POL-16, hito H6).** Debe alinearse con la propuesta de IA y RAG (sesión
   especial de la semana del 7 al 11 de diciembre).
5. Se mantienen las reglas no negociables del contrato (sección 4): RLS desde la primera migración,
   historial protegido, datos ficticios hasta el MVP, barrera fail-closed, revisión distinta de
   decisión, y EIPD confirmación/activación bloqueadas.

La implementación real (hitos H0 a H5) es un proyecto aparte y sigue el contrato adaptado.
