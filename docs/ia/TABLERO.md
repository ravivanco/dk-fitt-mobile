# TABLERO - dk-fitt-mobile

Etiquetas: #claude (Arquitecto) | #codex (Implementador) | #antigravity (Analista) | #richard | #damarys
Si una tarea está "en curso", pon quién la tiene: `(en curso: Damarys)`.

## Pendiente
- [ ] T-1 Completar [[Idea y requisitos]] con el estado real del proyecto #richard
- [ ] T-2 Leer el código y la documentación y proponer plan y prioridades #claude
- [ ] T-4 Probar el APK en el emulador Pixel 7 Pro (login, formularios, volver, barra inferior) #richard
- [ ] T-5 Decidir qué hacer con la pantalla `calendario` (no hay ningún botón que lleve a ella) #claude
- [ ] T-6 BLOQUEA EL MERGE de richard/fix-navegacion: ocultar el splash si la app abre fuera de "/" (deep link); hoy solo lo oculta app/index.tsx #codex
- [ ] T-7 Pasar fallbackHref a BackButton: "/perfil" en biom-editar y perfil-editar, "/ejercicios" en ejercicios/[deporte]; quitar imports de `router` sin usar #codex
- [ ] T-8 Reforzar .gitignore: .env, .env.* (!.env.example), *.keystore, keystore.properties, credentials.json, google-services.json, *.apk, *.aab #codex
- [ ] T-9 Quitar o envolver en `if (__DEV__)` los console.log con datos del usuario en store/auth.store.ts y app/home.tsx #codex
- [ ] T-10 Decidir: tokens en expo-secure-store (hoy en AsyncStorage) y carrera entre AuthSessionGuard e index al arrancar con sesión vencida #claude

## Hecho
- [x] T-3 Revisión de secretos y datos personales: archivos limpios (Antigravity) e historial limpio (búsqueda de patrones de Claude). Hallazgos → T-8 y T-9 (2026-12-03)
- [x] T-0 Crear la memoria compartida del equipo en docs/ia (2026-12-03)
