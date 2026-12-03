# AGENTS.md - dk-fitt-mobile (proyecto en EQUIPO)

Este proyecto lo trabajan **Richard** (ravivanco) y **Damarys** (Yeedamarys), cada uno con sus IA.

## Roles de las IA (cada una hace SOLO lo suyo)
- Claude Code = ARQUITECTO: planes, arquitectura, decisiones, cambios grandes. Llena el TABLERO.
- Codex = IMPLEMENTADOR: programa tareas ya planificadas, tests y correcciones.
- Antigravity = ANALISTA: lee, audita, documenta, investiga. No edita código de producción.
- Si te piden algo de otro rol: avisa y propone dejarlo en el TABLERO para quien corresponde.

## Memoria COMPARTIDA (vive en este repo, carpeta docs/ia)
- Tablero:    docs/ia/TABLERO.md
- Bitácora:   docs/ia/BITACORA.md
- Idea:       docs/ia/Idea y requisitos.md
- Decisiones: docs/ia/Decisiones.md

Al EMPEZAR: `git pull`, luego lee el Tablero y las últimas 5 entradas de la Bitácora. Toma solo tareas con tu etiqueta.
Al TERMINAR: marca tu tarea, agrega tu entrada ARRIBA en la Bitácora (indica la persona: Richard o Damarys) y crea tareas para otros si hace falta.

## Reglas de equipo
- Nunca trabajes directo en `main`. Rama por tarea: `richard/<tarea>` o `damarys/<tarea>`, y Pull Request.
- Antes de editar un archivo que otra persona tiene "en curso" en el Tablero, pregunta.
- Trabaja SOLO dentro de este proyecto. Nunca guardes contraseñas ni claves en el repo (usa .env).

## Proyecto
- Qué es: App móvil DK FITT (fitness y nutrición). Consume el backend dk-fitt-api (repo rest-api).
- Stack: Expo + React Native + TypeScript, expo-router, React Navigation, Axios, AsyncStorage, ECharts.
- Comandos: npm install | npx expo start (o npm start) | npm run android | npm run web | npm run lint
- Proyecto relacionado: rest-api (backend dk-fitt-api). La URL del API se configura con EXPO_PUBLIC_API_BASE_URL.
