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

### Auditoría de rendimiento 2026-12-06 — ESPERANDO APROBACIÓN DE RICHARD
Informe y plan de pruebas: [[AUDITORIA-RENDIMIENTO-2026-12-06]]. Flujo por tarea: Claude plan → Codex código → Antigravity prueba → Claude revisa → PR. Rama `richard/<tarea>`.
- [ ] APP-2 P0 control-calorico: catch y Reintentar (spinner infinito) + quitar la doble carga en control-calorico y progreso (S) · rama richard/app-2-cargas #codex #antigravity
- [ ] APP-1 P0 mi-plan: un solo me/active, dashboard solo del día visible, refrescar solo ese día al marcar (M) · rama richard/app-1-mi-plan-peticiones #codex #antigravity
- [ ] APP-3 P0 Stack.Protected (sesión + onboarding pendiente): Back tras logout/onboarding y deep link sin sesión; cierra T-19 (M) · rama richard/app-3-rutas-protegidas #codex #antigravity
- [ ] APP-5 P1 Arranque en frío: "Conectando con el servidor" + un intento compartido; según API-46 de rest-api (M) · rama richard/app-5-arranque-frio #codex #antigravity
- [ ] APP-6 P1 Catálogo de ejercicios: fuera del efecto de foco y con caché por sesión (M) · rama richard/app-6-catalogo-ejercicios #codex #antigravity
- [ ] APP-7 P1 datos-medicos: llamadas en paralelo, foods al abrir el selector, IMCGauge sin "Male"/edad 0 (M) · rama richard/app-7-datos-medicos #codex #antigravity
- [ ] APP-4 P1 Pestañas reales app/(tabs) con BottomNav como tabBar, después de APP-3 (L) · rama richard/app-4-tabs #codex #antigravity
- [ ] APP-8 P2 Permisos Android y allowBackup (unir a T-18) (M) #codex #antigravity
- [ ] APP-9 P2 Firma del APK distribuido, R8/shrink, expo-image (L) #codex #antigravity
- [ ] APP-10 P2 FlatList en menus y ejercicios/[deporte] (M) #codex #antigravity
- [ ] APP-11 P2 Errores recuperables, +not-found.tsx, fallback de form01 (M) #codex #antigravity

#### Prueba en vivo de Richard (Expo Go contra producción, 2026-12-07) — DIAGNÓSTICO, esperando aprobación
- [ ] APP-12 P0 "Uncaught (in promise)" en mi-plan cuando me/active da 500. Causa: `loadData` (mi-plan.tsx:635-708) solo tiene `try/finally`, sin catch, y se llama con `void loadData()` desde useFocusEffect. El interceptor (api.client.ts:450-455) rechaza bien; lo que falla es que nadie lo atrapa. Arreglo: catch con estado de error y Reintentar en todas las cargas (se une a APP-2 y APP-11) #codex #antigravity
- [ ] APP-13 P0 Doble registro de comida: el botón ya se deshabilita (`confirmingMeal`), pero cada reintento vuelve a hacer `POST /additional-intake` y `PATCH /confirm` (control-calorico.tsx:626-657), así que un confirm que falló pero se guardó acaba duplicado. Arreglo: guardar el id del registro, reintentar solo el confirm y, si falla, refrescar el dashboard antes de permitir reintentar. Depende de API-57 (confirm idempotente) #codex #antigravity
- [ ] APP-14 P1 Login con teclado: compensación triple del teclado (adjustResize + KeyboardAvoidingView 'height' + paddingBottom keyboardHeight+120, ver H-15) y sin returnKeyType/onSubmitEditing (T-26). El botón de configuración flotante **no es de la app**: es el de herramientas de Expo Go y no sale en el APK; confirmarlo en el APK #codex #antigravity
- APP-1 confirmado en vivo: unos 30 dashboards por sesión y unas 50 peticiones del límite. El aviso "duplicated day ids" (plan.service.ts:1141) viene de dos dias_plan con la misma fecha (API-58): la app no debe ocultarlo con sufijos sin avisar.
- APP-5 confirmado en vivo: ERR_NETWORK en el primer login por el arranque en frío de Render. Mensaje "El servidor está iniciando, reintentando…" y un reintento automático.
- Nota: estas pruebas fueron en modo desarrollo (Expo Go). Las mediciones de rendimiento van en APK release.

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
