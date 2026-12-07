# G2 · Cavos en Vercel · 2026-12-06

## Diagnóstico

El usuario observó en `https://soroban-pulse.vercel.app/` el aviso: `Configure NEXT_PUBLIC_CAVOS_APP_ID in apps/web/.env.local and register your localhost origin in Cavos to enable email / Google sign-in.` El componente `apps/web/app/cavos-connection.tsx` muestra ese aviso cuando el ID público no estaba presente al compilar Next.js. No demuestra un fallo de OAuth ni de patrocinio: el botón todavía no abre Cavos.

En la página **Vercel → soroban-pulse → Settings → Environment Variables**, solo figuraba `STELLAR_MAINNET_RPC_URL` para Production. En **Cavos → SOROBAN PULSE → Settings**, ya figuraban `https://soroban-pulse.vercel.app/` y las rutas usadas en Callback URLs, además de `https://soroban-pulse.vercel.app` en Allowed web origins. No se cambiaron esos ajustes.

Se añadieron en Vercel, alcance Production, como variables `Config` públicas:

- `NEXT_PUBLIC_CAVOS_APP_ID`: ID UUID de la app `SOROBAN PULSE` visible en el dashboard Cavos (sin copiar secretos).
- `NEXT_PUBLIC_CAVOS_ENVIRONMENT=production`.

Vercel confirmó `Added Environment Variable successfully. A new deployment is needed for changes to take effect.` Se inició `Redeploy` sobre el despliegue Production actual, con Build Cache desactivada. Vercel mostró **Verify Your Identity**; el usuario introdujo el código directamente en Opera. El agente no lo solicitó ni registró. El despliegue `DXyeWkJEebNHrGWmpeFNUiRd4xHw` quedó **Ready** en Production el 2026-12-06, y Vercel creó el deployment nuevo desde `codex/poc-core-capabilities`.

Tras recargar `https://soroban-pulse.vercel.app/`, desapareció el aviso por variable ausente. El botón Cavos dejó de mostrar `Loading Cavos…` y abrió `Sign in to SOROBAN PULSE` con Google, Apple y email; el agente cerró el modal sin autenticarse. Después el usuario confirmó que completó login con **Google sin error** en otra pestaña del mismo dominio; allí se observó en el header `GBDKW…LE6M · Sign out` bajo red Testnet. Esto prueba sesión Google visible en la web pública, no cuenta on-chain ni firma/patrocinio TTL. Email en Production no se probó en esta sesión.

El primer intento de guardar usó erróneamente un ID de entorno `cav_…` como `NEXT_PUBLIC_CAVOS_APP_ID`; la revisión automática lo rechazó. El formulario se descartó y no se guardó. El segundo intento usó el UUID de la app y fue aceptado por Vercel. El ID local de development y la cuenta Testnet anterior se conservaron sin cambios.

Esta corrección de configuración no cierra G2: login Google/email, cuenta y patrocinio TTL requieren evidencia propia; el rechazo del relayer a `ExtendFootprintTTL` sigue sin resolver.
