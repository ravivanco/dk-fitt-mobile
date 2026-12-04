# TABLERO - dk-fitt-mobile

Etiquetas: #claude (Arquitecto) | #codex (Implementador) | #antigravity (Analista) | #richard | #damarys
Si una tarea está "en curso", pon quién la tiene: `(en curso: Damarys)`.
Numeración: desde 2026-12-03 las tareas nuevas usan el prefijo `APP-` (APP-1, APP-2…). Las T-xx existentes conservan su número.

## Pendiente
- [ ] T-1 Completar [[Idea y requisitos]] con el estado real del proyecto #richard
- [ ] T-2 Leer el código y la documentación y proponer plan y prioridades #claude
- [ ] T-4 Probar el APK en el emulador Pixel 7 Pro (login, formularios, volver, barra inferior). Incluye la lista de pruebas de la auditoría (Bitácora 2026-12-03) #richard
- [ ] T-5 Decidir qué hacer con la pantalla `calendario` (no hay ningún botón que lleve a ella) #claude
- [ ] T-8 Reforzar .gitignore: .env, .env.* (!.env.example), *.keystore, keystore.properties, credentials.json, google-services.json, *.apk, *.aab #codex
- [ ] T-10 Decidir: tokens en expo-secure-store (hoy en AsyncStorage) y carrera entre AuthSessionGuard e index al arrancar con sesión vencida #claude. Ampliada: loadSession no valida expires_at; isSessionInactive falla abierto si falta la marca; markActivity puede revivir una sesión vencida; al cerrar por inactividad se revoca "de mejor esfuerzo", pero si el access_token ya venció el POST /auth/logout da 401 y el refresh_token queda vivo → rest-api debería aceptar logout solo con refresh_token. PROPUESTA ENVIADA, esperando aprobación de Richard

### Auditoría 2026-12-03 (P0 rompe la app · P1 grave · P2 importante · P3 pulido)
- [ ] T-18 P1 Configuración: android.allowBackup=false, permisos de cámara y fotos para expo-image-picker en app.json, URL del API por perfil en eas.json y exigir https fuera de __DEV__ #claude. PROPUESTA ENVIADA
- [ ] T-19 P1 Rutas privadas sin guardia: un deep link (dkfittmobile://datos-medicos) abre la pantalla sin sesión #claude. PROPUESTA ENVIADA
- [ ] T-21 P2 Fotos de comida: se suben al elegirlas y quedan huérfanas en el servidor al descartarlas; base64 enviado dos veces sin límite de tamaño. El DELETE /upload/image solo lo permite a nutricionista/admin #claude (requiere backend). PROPUESTA ENVIADA
- [ ] T-22 P1 Accesibilidad: ningún botón de solo icono tiene accessibilityLabel (BackButton y 16+); BottomNav sin role/selected; login y registro usan placeholder como única etiqueta #codex (grupo 3, después del emulador)
- [ ] T-23 P1 Contraste y tamaño: gris #8e8579 (33 usos) ≈3.6:1 sobre blanco (mínimo 4.5:1); 56 textos de 9-11px; etiquetas de BottomNav de 10px #codex (grupo 3)
- [ ] T-25 P2 52 Pressable sin respuesta visual al tocar (incluida BottomNav) y 5 valores distintos de activeOpacity. Unificar #codex (grupo 3)
- [ ] T-26 P2 Formularios de acceso: sin autoComplete/textContentType (autorrelleno de contraseña), sin returnKeyType/onSubmitEditing, sin maxLength; textos "Contrasena" sin ñ; "¿Olvidó su contraseña?" no hace nada #codex (grupo 3)
- [ ] T-27 P2 Sistema de diseño: 1449 colores hex fijos, 25 tamaños de letra, 36 radios, 49% de espaciados fuera de la grilla de 4; constants/theme.ts y Themed* son restos de plantilla sin uso. Definir tokens y migrar por pantalla #claude
- [ ] T-28 P2 Capas: pantallas llaman apiClient/AsyncStorage directo; /clinical-evaluations/me/history repetida en 4 pantallas (ahora también biom-editar), /foods?limit=500 en 5 sitios; claves de sesión duplicadas en api.client y auth.store #claude
- [ ] T-29 P2 Archivos gigantes sin tests: control-calorico 2435 líneas, mi-plan 2116, plan.service 1955, datos-medicos 1430. Plan para dividirlos #claude
- [ ] T-30 P2 Errores: no hay ErrorBoundary (un error de render deja la pantalla en blanco); en ejercicios, un fallo de carga se ve como lista vacía sin reintentar; textos que nombran "la API" o campos internos #codex (grupo 3)
- [ ] T-31 P3 Emojis como iconos (calendario, control-calorico, datos-medicos) mezclados con MaterialCommunityIcons; 12+ tamaños de icono #codex
- [ ] T-32 P3 Rendimiento sin medir: catálogo de 500 alimentos con .map en ScrollView (datos-medicos), BottomNav usa router.replace y remonta cada pestaña, echarts instalado sin uso. Medir en el emulador antes de tocar #richard
- [ ] T-34 P2 rest-api: endpoint para que el paciente edite nombres, apellidos, edad y foto (p. ej. PUT /users/me). Hasta entonces perfil-editar queda en solo lectura con "Próximamente" #richard (repo rest-api)
- [ ] T-35 P2 Dependencias: tras `expo install --fix` quedan 22 vulnerabilidades (2 críticas: cross-spawn y shell-quote, herramientas de build que no van en la app; altas: axios, form-data, ws…). `npm audit fix` SIN --force las corregiría sin romper; las de expo/expo-router/zod/query-string solo se corrigen subiendo de SDK (no se toca). Esperando que Richard apruebe `npm audit fix` #richard
- [ ] T-36 P2 mi-plan: el cambio de ejercicios del día (@dk_fitt:exercise_change) vive solo en el teléfono; al cerrar sesión se pierde y se reinicia el límite de 1 cambio diario. Decidir si va al backend #claude

## Hecho
- [x] T-33 Antigravity revisó los efectos de los grupos 1 y 2 en otras pantallas (2026-12-03)
- [x] T-24 Tema claro fijo en app.json y StatusBar oscura en la raíz. Claude, aprobó Codex (2026-12-03, b41925a)
- [x] T-20 `npx expo install --fix` alineó los paquetes a Expo SDK 55: npm audit pasó de 35 a 22 vulnerabilidades; el resto queda en T-35. Claude (2026-12-03, b41925a)
- [x] T-17 El logout revoca el refresh_token aunque la sesión esté inactiva; el cierre automático por inactividad del guard también revoca. Claude, aprobó Codex (2026-12-03, b41925a)
- [x] T-16 Sin JSON interno del backend en la UI; los 5xx usan mensaje genérico y sin backendData; 409 genérico. Claude, aprobó Codex (2026-12-03, b41925a)
- [x] T-9 En producción console.* queda en silencio; fuera los logs con datos personales; los logs de desarrollo censuran contraseñas y tokens. Claude, aprobó Codex (2026-12-03, b41925a)
- [x] T-15 form07 actualiza solo el usuario (authStore.updateUser) sin cambiar la expiración. Claude, aprobó Codex (2026-12-03, b3f9e1d)
- [x] T-14 clearUserData() borra los datos de la cuenta y vacía los cachés; una época de sesión y un candado evitan carreras al cambiar de cuenta. Claude, aprobó Codex (2026-12-03, b3f9e1d)
- [x] T-13 Refresh en una sola vuelta, con timeout; sin red no se cierra la sesión; el 401 del login no refresca. Claude, aprobó Codex (2026-12-03, b3f9e1d)
- [x] T-12 El Alert de error del login sale desde un useEffect. Claude, aprobó Codex (2026-12-03, b3f9e1d)
- [x] T-11 biom-editar guarda el peso (POST /weight-records) y muestra la bioimpedancia en solo lectura; perfil-editar en solo lectura con "Próximamente" (falta endpoint → T-34). Claude, aprobó Codex (2026-12-03, b3f9e1d)
- [x] T-7 fallbackHref en BackButton ("/perfil" en biom-editar y perfil-editar, "/ejercicios" en ejercicios/[deporte]) y se quitaron los imports de router sin usar. Lo hizo Claude y lo aprobó Codex (2026-12-03)
- [x] T-6 _layout oculta el splash si la app abre fuera de "/" (deep link). Lo hizo Claude y lo aprobó Codex. Ya no bloquea el merge (2026-12-03)
- [x] T-3 Revisión de secretos y datos personales: archivos limpios (Antigravity) e historial limpio (búsqueda de patrones de Claude). Hallazgos → T-8 y T-9 (2026-12-03)
- [x] T-0 Crear la memoria compartida del equipo en docs/ia (2026-12-03)
