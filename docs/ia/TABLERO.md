# TABLERO - dk-fitt-mobile

Etiquetas: #claude (Arquitecto) | #codex (Implementador) | #antigravity (Analista) | #richard | #damarys
Si una tarea está "en curso", pon quién la tiene: `(en curso: Damarys)`.

## Pendiente
- [ ] T-1 Completar [[Idea y requisitos]] con el estado real del proyecto #richard
- [ ] T-2 Leer el código y la documentación y proponer plan y prioridades #claude
- [ ] T-4 Probar el APK en el emulador Pixel 7 Pro (login, formularios, volver, barra inferior) #richard
- [ ] T-5 Decidir qué hacer con la pantalla `calendario` (no hay ningún botón que lleve a ella) #claude
- [ ] T-8 Reforzar .gitignore: .env, .env.* (!.env.example), *.keystore, keystore.properties, credentials.json, google-services.json, *.apk, *.aab #codex
- [ ] T-9 Quitar o envolver en `if (__DEV__)` los console.log con datos del usuario en store/auth.store.ts y app/home.tsx #codex
- [ ] T-10 Decidir: tokens en expo-secure-store (hoy en AsyncStorage) y carrera entre AuthSessionGuard e index al arrancar con sesión vencida #claude

## Hecho
- [x] T-7 fallbackHref en BackButton ("/perfil" en biom-editar y perfil-editar, "/ejercicios" en ejercicios/[deporte]) y se quitaron los imports de router sin usar. Lo hizo Claude y lo aprobó Codex (2026-12-03)
- [x] T-6 _layout oculta el splash si la app abre fuera de "/" (deep link). Lo hizo Claude y lo aprobó Codex. Ya no bloquea el merge (2026-12-03)
- [x] T-3 Revisión de secretos y datos personales: archivos limpios (Antigravity) e historial limpio (búsqueda de patrones de Claude). Hallazgos → T-8 y T-9 (2026-12-03)
- [x] T-0 Crear la memoria compartida del equipo en docs/ia (2026-12-03)
