# Diagnóstico TTL pagado por Varial · Testnet

## Resultado confirmado · 2026-12-06 10:17 CST

Usuario completó ambas firmas y el envío manual. Verificación independiente con `node scripts/verify-g2-varial.mjs`: RPC SUCCESS y Horizon successful=true, ledger6110029, hash `ef9bc95327f9bb88a278807c499680784b8b0ee74d9ee97a55e8c31a08691777`. Envelope fee-bump con pagador Varial esperado; hash interior coincide exactamente con la preparación. Operación ExtendFootprintTTL518400.

Relectura ledger6110039: TTL de instancia pasó de6202562 a6628429 (=ledger de ejecución6110029+518400). Horizon fee_charged370192stroops =0.0370192testXLM, inferior al máximo430455. Saldo Varial16674.3336871, diferencia0.0370192 respecto de la lectura previa. Cavos conserva saldo0. Prueba alternativa completada; G2 permanece bloqueada por patrocinio Cavos y G8 no se cierra con un solo proveedor/red. [Respuesta pública y comprobaciones](g2-varial-confirmation.json).

La intervención descrita abajo es histórica y ya se completó. No volver a enviar esta preparación.

2026-12-06. Usuario autoriza alternativa pagada con su cuenta; no demuestra patrocinio Cavos ni cierra G2/G8. No transacciones Mainnet.

- Cuenta pagadora: `GCEEJRQKKLIR2H6367QOA2CICMMET4VCLVI54UD2D5DB2UAX4XWLTGML`.
- Horizon HTTP200: saldo nativo16674.3707063 XLM, sin pasivos, un firmante maestro peso1; low_threshold0. La comprobación se repite antes de firmas/envío.
- Cuenta interior Cavos: `GDUEBMWTEKPSDO4QQMEQYH47JO6N332GWVJ6FSBJLNFLKIWBVKESLQUM`, saldo0.
- Preparación independiente: `scripts/prepare-g2-testnet.mjs --varial`. Conserva JSON y bloqueo Cavos originales. Lee cuentas/TTL y simula sin authMode; no firma/envía.
- [Preparación](g2-varial-preparation.json): ledger6109966, TTL6202562, extensión518400ledgers; fee interior430355stroops, exterior430455stroops =0.0430455 XLM de prueba. Límite duro1testXLM. Caducidad2026-12-06 10:41:20 CST.
- Browser Opera, localhost3000, sesión Cavos lista: Account status → Load Varial preparation mostró pagador, importe, vencimiento, botón1habilitado y botones2/3deshabilitados. Captura inspeccionada. No se pulsaron firmas ni envío.
- Kit2.8.0 usa VarialModule por export modules/freighter (nombre legado). Consulta red real de extensión y cuenta, exige Testnet y pagador fijo. Verifica criptográficamente firmas y correspondencia exacta del envelope fee-bump/inner antes de envío directo RPC. No usa relayer Cavos.
- Hash persistido en localStorage antes de sendTransaction; recarga/timeout bloquean reintento y permiten consulta read-only. No borrar hasta investigar resultado. Confirmación RPC y relectura TTL siguen pendientes.

## Validación local

- `node --import tsx --test scripts/g2-probe.test.ts`:8/8. Rechaza firma ausente/incorrecta, pagador/fee/red alterados, preparación caducada y modificación interior. No prueba firma real Varial.
- `node node_modules/eslint/bin/eslint.js apps/web/app/g2-probe.ts apps/web/app/g2-probe-panel.tsx apps/web/app/g2-varial-panel.tsx`:pasa.
- `& 'C:/Program Files/nodejs/npm.cmd' run build -w @pulse/web`:pasa con TypeScript.
- Prettier aplicado a archivos cambiados. npm/npx del PATH apuntan a instalación ausente; usar npm.cmd de Program Files o binarios locales.

## Intervención pendiente

En http://localhost:3000, red Testnet, Account status → Pay TTL fee with Varial. Seleccionar en extensión Varial Testnet y cuenta GCEE…TGML. Revisar coste máximo0.0430455testXLM y firmar botones1(Cavos),2(Varial),3(envío/pago). Luego Check previous submission. Compartir hash/estado/error sin secretos. Si expire la preparación, detenerse para regenerarla; si existe intento, consultar hash primero.

Referencia de fee-bump y umbral bajo del pagador: https://github.com/stellar/stellar-protocol/blob/master/core/cap-0015.md. Esta evidencia no acredita compatibilidad real de firma hasta recibir resultado manual.
