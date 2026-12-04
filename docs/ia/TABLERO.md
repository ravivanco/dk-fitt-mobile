# TABLERO - dk-fitt-mobile

Etiquetas: #claude (Arquitecto) | #codex (Implementador) | #antigravity (Analista) | #richard | #damarys
Si una tarea está "en curso", pon quién la tiene: `(en curso: Damarys)`.

## Pendiente
- [ ] T-1 Completar [[Idea y requisitos]] con el estado real del proyecto #richard
- [ ] T-2 Leer el código y la documentación y proponer plan y prioridades #claude
- [ ] T-4 Probar el APK en el emulador Pixel 7 Pro (login, formularios, volver, barra inferior) #richard
- [ ] T-5 Decidir qué hacer con la pantalla `calendario` (no hay ningún botón que lleve a ella) #claude
- [ ] T-8 Reforzar .gitignore: .env, .env.* (!.env.example), *.keystore, keystore.properties, credentials.json, google-services.json, *.apk, *.aab #codex
- [ ] T-9 Quitar o envolver en `if (__DEV__)` los console.log con datos del usuario en store/auth.store.ts y app/home.tsx #codex. Ampliada por la auditoría: también datos-medicos (10), perfil, perfil-editar, biom-editar, control-calorico:186, home:223; y el log de errores de api.client imprime `request.data` sin censurar (contraseña en /auth/login)
- [ ] T-10 Decidir: tokens en expo-secure-store (hoy en AsyncStorage) y carrera entre AuthSessionGuard e index al arrancar con sesión vencida #claude. Ampliada: loadSession no valida expires_at; isSessionInactive falla abierto si falta la marca; markActivity puede revivir una sesión vencida

### Auditoría 2026-12-03 (P0 rompe la app · P1 grave · P2 importante · P3 pulido)
- [ ] T-11 P0 perfil-editar y biom-editar muestran "Éxito" sin guardar nada (TODO sin API). Decidir: conectar el endpoint o desactivar el botón #claude
- [ ] T-12 P0 login.tsx:58 llama Alert.alert dentro del render: la alerta se repite en cada nuevo render. Pasarla a useEffect #codex
- [ ] T-13 P0 api.client: refresh de token sin cola (refrescos simultáneos), un fallo de red al refrescar cierra la sesión, el 401 de /auth/login intenta refrescar, axios.post de refresh sin timeout #claude (diseño) #codex
- [ ] T-14 P0 Datos de la cuenta anterior al cambiar de usuario: caché dashboardsByDate, OnboardingContext y claves globales de AsyncStorage (weekly_plan_state, exercise_change, planActive, calorie_dashboard) no se borran al cerrar sesión #codex
- [ ] T-15 P0 form07-deporte reescribe la sesión con expires_in: 900 fijo y altera la expiración real del token. Actualizar solo el usuario #codex
- [ ] T-16 P1 Mensajes internos del backend en la UI: form07 muestra JSON.stringify(backendData) en un Alert; api.client concatena details incluso en 5xx; todo 409 dice "correo ya registrado" #codex
- [ ] T-17 P1 logout no revoca el refresh_token si la sesión venció por inactividad (loadSession la borra antes del POST /auth/logout) #codex
- [ ] T-18 P1 Configuración: android.allowBackup=false, permisos de cámara y fotos para expo-image-picker en app.json, URL del API por perfil en eas.json y exigir https fuera de __DEV__ #claude
- [ ] T-19 P1 Rutas privadas sin guardia: un deep link (dkfittmobile://datos-medicos) abre la pantalla sin sesión #claude
- [ ] T-20 P1 npm audit: 35 vulnerabilidades (2 críticas, 21 altas), casi todas de herramientas de build. Probar `npm audit fix` sin --force #codex
- [ ] T-21 P2 Fotos de comida: se suben al elegirlas y quedan huérfanas en el servidor al descartarlas; base64 enviado dos veces sin límite de tamaño #claude (requiere backend)
- [ ] T-22 P1 Accesibilidad: ningún botón de solo icono tiene accessibilityLabel (BackButton y 16+); BottomNav sin role/selected; login y registro usan placeholder como única etiqueta #codex
- [ ] T-23 P1 Contraste y tamaño: gris #8e8579 (33 usos) ≈3.6:1 sobre blanco (mínimo 4.5:1); 56 textos de 9-11px; etiquetas de BottomNav de 10px #codex
- [ ] T-24 P1 Modo oscuro roto: app.json dice "automatic" pero todo está pintado en claro y no hay StatusBar → iconos de la barra blancos sobre fondo claro. Fijar "light" y poner un StatusBar oscuro #codex
- [ ] T-25 P2 52 Pressable sin respuesta visual al tocar (incluida BottomNav) y 5 valores distintos de activeOpacity. Unificar #codex
- [ ] T-26 P2 Formularios de acceso: sin autoComplete/textContentType (autorrelleno de contraseña), sin returnKeyType/onSubmitEditing, sin maxLength; textos "Contrasena" sin ñ; "¿Olvidó su contraseña?" no hace nada #codex
- [ ] T-27 P2 Sistema de diseño: 1449 colores hex fijos, 25 tamaños de letra, 36 radios, 49% de espaciados fuera de la grilla de 4; constants/theme.ts y Themed* son restos de plantilla sin uso. Definir tokens y migrar por pantalla #claude
- [ ] T-28 P2 Capas: pantallas llaman apiClient/AsyncStorage directo; /clinical-evaluations/me/history repetida en 3 pantallas, /foods?limit=500 en 5 sitios; claves de sesión duplicadas en api.client y auth.store #claude
- [ ] T-29 P2 Archivos gigantes sin tests: control-calorico 2435 líneas, mi-plan 2116, plan.service 1955, datos-medicos 1430. Plan para dividirlos #claude
- [ ] T-30 P2 Errores: no hay ErrorBoundary (un error de render deja la pantalla en blanco); en ejercicios, un fallo de carga se ve como lista vacía sin reintentar; textos que nombran "la API" o campos internos #codex
- [ ] T-31 P3 Emojis como iconos (calendario, control-calorico, datos-medicos) mezclados con MaterialCommunityIcons; 12+ tamaños de icono #codex
- [ ] T-32 P3 Rendimiento sin medir: catálogo de 500 alimentos con .map en ScrollView (datos-medicos), BottomNav usa router.replace y remonta cada pestaña, echarts instalado sin uso. Medir en el emulador antes de tocar #richard
- [ ] T-33 P1 Tras cada grupo corregido: buscar efectos en otras pantallas #antigravity

## Hecho
- [x] T-7 fallbackHref en BackButton ("/perfil" en biom-editar y perfil-editar, "/ejercicios" en ejercicios/[deporte]) y se quitaron los imports de router sin usar. Lo hizo Claude y lo aprobó Codex (2026-12-03)
- [x] T-6 _layout oculta el splash si la app abre fuera de "/" (deep link). Lo hizo Claude y lo aprobó Codex. Ya no bloquea el merge (2026-12-03)
- [x] T-3 Revisión de secretos y datos personales: archivos limpios (Antigravity) e historial limpio (búsqueda de patrones de Claude). Hallazgos → T-8 y T-9 (2026-12-03)
- [x] T-0 Crear la memoria compartida del equipo en docs/ia (2026-12-03)
