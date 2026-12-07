# BITÁCORA - dk-fitt-mobile

Entradas nuevas ARRIBA. Máximo 5 líneas. Siempre indica la persona y la IA.

## 2026-12-06 - Richard (Claude Code) - Auditoría de rendimiento (solo lectura)
- Hice: auditoría con Antigravity (análisis y plan de pruebas) y Codex (revisión y esfuerzo). Verifiqué en el código los hallazgos clave y descarté 3. Sin cambios de código.
- Archivos: docs/ia/AUDITORIA-RENDIMIENTO-2026-12-06.md (NUEVO) y TABLERO.md (APP-1 a APP-11).
- Estado: esperando la aprobación de Richard. Causas: mi-plan hace 12-16 peticiones al abrir y 22-30 por comida marcada; spinner infinito; Back a pantallas privadas; Render free.
- Sigue: Richard aprueba y ejecuta el plan de pruebas (línea base); luego APP-2 → APP-1 → APP-3. Backend en rest-api (API-45 a API-56).

## 2026-12-03 21:37 - Richard (Claude Code) - Auditoría: grupos 1 y 2 (T-9, T-11 a T-17, T-20, T-24) + T-33
- Hice: rama richard/auditoria-ui con 3 commits (b3f9e1d grupo 1, b41925a grupo 2, 4d31987 efectos que halló Antigravity). Sesión: refresh en una vuelta y con timeout, época y candado al cambiar de cuenta, borrado de datos al salir, revocación del token. Sin "Éxito" falso; logs mudos en producción; tema claro; expo install --fix. tsc OK y Codex revisó cada grupo. Sin push.
- Archivos: src/services (api.client, calorie, profile, auth), src/store (auth.store, user-data NUEVO, calorie-control-dashboard), app/ (biom-editar, perfil-editar, perfil, home, login, _layout), form07, auth-session-guard, onboarding-context, app.json, package*.json.
- Estado: falta probar en el emulador (recompilar el APK: cambiaron app.json y dependencias). Propuestas enviadas para T-10, T-18, T-19 y T-21; nuevas: T-34, T-35 y T-36.
- Sigue: Richard prueba en el emulador (T-4) y aprueba las propuestas y `npm audit fix` (T-35); luego el grupo 3 (T-22, T-23, T-25, T-26, T-30).

## 2026-12-03 20:04 - Richard (Claude Code) - T-6 y T-7
- Hice: el splash se oculta en deep link (T-6) y BackButton recibe fallbackHref (T-7). tsc sin errores. Codex revisó y aprobó (el conector consultar_codex ya funciona). Commit d7ffe2a en richard/fix-navegacion (sin push).
- Archivos: src/app/_layout.tsx, biom-editar.tsx, perfil-editar.tsx, ejercicios/[deporte].tsx, docs/ia/TABLERO.md y BITACORA.md.
- Estado: hecho. Ya nada bloquea el merge; falta probarlo en el emulador.
- Sigue: Richard sube la rama, abre el PR y prueba el APK (T-4); Codex hace T-8 y T-9; Claude, T-10.

## 2026-12-03 - Richard (Claude Code) - revisión de navegación + T-3
- Hice: revisión de equipo (Antigravity sí; Codex se colgó y revisó Claude), commit e0c9611 en la rama richard/fix-navegacion (sin push). T-3 cerrada.
- Archivos: los de la entrada anterior + docs/ia/TABLERO.md y BITACORA.md.
- Estado: commit hecho; el PR todavía no se abre. Antes del merge hay que resolver T-6 (splash congelado en deep link).
- Sigue: Richard sube la rama y abre el PR; Codex T-6 a T-9; Richard prueba el APK (T-4).

## 2026-12-03 10:04 - Richard (Claude chat) - T-4 navegación y APK
- Hice: arranque con <Redirect> en app/index.tsx (antes navegaba antes de montar), volver() seguro en formularios y edición, 49 tildes rotas corregidas (incluida la regex de oraciones de plan.service).
- Archivos: src/app/_layout.tsx, src/app/index.tsx, src/navigation/*, forms 01-07, biom-editar, perfil-editar, ejercicios/[deporte], datos-medicos, mi-plan, control-calorico, plan.service, intake-image.service.
- Estado: en revisión. tsc sin errores; falta probar en emulador.
- Sigue: Richard compila el APK con C:\RICHARD\_kit\scripts\construir-apk.ps1 y lo prueba.

## 2026-12-03 - Richard (Claude chat) - T-0
- Hice: creé la memoria compartida en docs/ia y el AGENTS.md de equipo (Richard + Damarys).
- Estado: hecho.
- Sigue: Richard sube estos archivos; Damarys hace `git pull`.
