# BITÁCORA - dk-fitt-mobile

Entradas nuevas ARRIBA. Máximo 5 líneas. Siempre indica la persona y la IA.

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
