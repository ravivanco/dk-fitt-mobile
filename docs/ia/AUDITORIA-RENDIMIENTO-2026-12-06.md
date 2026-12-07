# Auditoría de rendimiento, errores y navegación — dk-fitt-mobile (2026-12-06)

Rama: `richard/auditoria-ui` (incluye `richard/fix-navegacion`). Nadie modificó código en esta fase.
Equipo: Claude (plan y verificación) · Antigravity (análisis y plan de pruebas) · Codex (revisión del plan y esfuerzo).
Auditoría hermana del backend: `rest-api/docs/ia/AUDITORIA-API-2026-12-06.md` (rama `richard/auditoria-api`).

## Conclusión

La lentitud tiene tres causas que se suman:

1. **La app pide demasiado.** `mi-plan` hace 12-16 peticiones al abrirse y 22-30 por cada comida marcada. `control-calorico` y `progreso` cargan sus datos dos veces. La barra inferior vuelve a montar la pestaña y repite todas las cargas.
2. **El backend es caro y está dormido.** Render free tarda en despertar más que el timeout de 15 s de la app. Algunos endpoints lanzan decenas de consultas, y el límite global es de 200 peticiones por IP.
3. **Ante un fallo, la app no siempre deja salir.** Una pantalla puede quedarse cargando para siempre y el Back de Android puede volver a una pantalla privada.

## Fase 1: qué ya estaba resuelto en la rama

| Reportado | Estado |
|---|---|
| Arranque que navegaba antes de montar el Stack | Resuelto en e0c9611 (`<Redirect>` en `app/index.tsx`) |
| Volver sin historial (GO_BACK) | Resuelto en e0c9611 y d7ffe2a (`volver()` y `fallbackHref`, T-7) |
| Splash congelado al abrir con deep link | Resuelto en d7ffe2a (T-6, `_layout.tsx:23-27`) |
| Sesión: refresh, carreras al cambiar de cuenta, logout | Resuelto en b3f9e1d y b41925a (T-12 a T-17) |
| Logs con datos personales en release | Resuelto en b41925a (T-9) |
| Deep link sin sesión (T-19), tokens en AsyncStorage (T-10), app.json/eas (T-18) | Pendiente: hay propuesta, falta aprobación |
| **Prueba en el emulador (T-4)** | **Nunca se hizo**: nada se ha validado aún en un APK |

## Hallazgos verificados y plan

Esfuerzo (estimado por Codex): S < 2 h · M medio día · L 1-2 días. Todas las tareas las implementa #codex y las prueba #antigravity.

| # | Sev. | Área | Archivo:línea | Evidencia | Arreglo propuesto | Esf. | Implementa | Prueba |
|---|---|---|---|---|---|---|---|---|
| APP-1 | P0 | Datos | `app/mi-plan.tsx:639`, `services/plan.service.ts:277,1646,1887` | `/nutrition-plans/me/active` 2 veces en serie y un `GET /calorie-control/dashboard` por cada día del plan; marcar una comida repite todo | Reutilizar el payload del plan ya leído, pedir solo el día visible y refrescar solo ese día al marcar. Ignorar respuestas atrasadas al cambiar de día o de cuenta. Después usar el endpoint de rango (API-50) | M | #codex | #antigravity CP-11, CP-12 |
| APP-2 | P0 | Errores | `app/control-calorico.tsx:189,214-222`, `app/progreso.tsx:351-359` | El `Promise.all` no tiene catch, así que la pantalla se queda cargando para siempre (`!balanceDashboard`). Además se carga dos veces (useEffect + useFocusEffect) | Un solo `useFocusEffect` con estado de error, botón Reintentar y limpieza devuelta por el propio efecto | S | #codex | #antigravity CP-15, CP-22, CP-27 |
| APP-3 | P0 | Navegación | `hooks/use-auth.ts:62,84,88`, `services/api.client.ts:220,250`, `components/auth-session-guard.tsx:32`, `app/onboarding/loading.tsx:86` | `router.replace` deja el historial debajo: tras cerrar sesión, Back vuelve a una pantalla privada; tras el onboarding, vuelve a form06 | `Stack.Protected` con sesión ya hidratada y **una condición aparte para el onboarding pendiente**. También cierra T-19 (deep link sin sesión) | M | #codex | #antigravity CP-08, CP-25, CP-26, CP-28 |
| APP-4 | P1 | Navegación | `components/navigation/bottom-nav.tsx:35` | `router.replace` en cada pestaña: la pantalla se vuelve a montar y repite todas las cargas, aunque ya esté activa | Grupo `app/(tabs)` con `<Tabs>` y la BottomNav actual como `tabBar` (las URL no cambian). La política de refresco con `useFocusEffect` se define aparte | L | #codex (después de APP-3) | #antigravity CP-24 |
| APP-5 | P1 | Red | `services/api.client.ts:73` | Timeout de 15 s frente a un arranque en frío de Render de 30-60 s (algunos servicios ya usan 60 s) | Mensaje "Conectando con el servidor" y un solo intento de arranque compartido, con margen suficiente. Reintentar solo lecturas | M | #codex (según API-46) | #antigravity CP-01, CP-03 en frío |
| APP-6 | P1 | Datos | `app/mi-plan.tsx:813`, `services/exercise.service.ts:188` | `exerciseCatalog` en las dependencias del efecto de foco hace que se vuelva a ejecutar. El catálogo se pagina hasta 50 páginas sin caché | Cargar el catálogo fuera del efecto, con caché por sesión y una sola petición en vuelo. `clearUserData` impide que una respuesta vieja vuelva a llenarla | M | #codex | #antigravity CP-14, CP-20 |
| APP-7 | P1 | Datos/UI | `app/datos-medicos.tsx:547-588,997` | 3 llamadas en serie, `/foods?limit=500` al montar y filtro sin memo. `IMCGauge gender="Male" age={0}` muestra "Hombre" a todas (el IMC se calcula bien) | Paralelizar las llamadas, cargar el catálogo al abrir el selector y usar el género y la edad reales, u omitirlos | M | #codex | #antigravity CP-18, CP-19 |
| APP-8 | P2 | Config | `android/app/src/main/AndroidManifest.xml:4-5,15` | `RECORD_AUDIO`, `SYSTEM_ALERT_WINDOW`, `allowBackup=true` y sin `CAMERA` (Android generado en local) | Unir a T-18: configurar en app.json y revisar el manifiesto fusionado del APK final | M | #codex | #antigravity CP-17 |
| APP-9 | P2 | Build | `android/app/build.gradle:69,110-118` | Release con `debug.keystore` y sin minify/shrink. `Image` de RN en 5 pantallas | Primero resolver la firma del APK que se distribuye (un cambio de certificado impide actualizar). Luego medir R8 y pasar a `expo-image` donde aporte | L | #codex | #antigravity (tamaño de APK, memoria) |
| APP-10 | P2 | Listas | `app/menus.tsx:309`, `app/ejercicios/[deporte].tsx:171` | 0 FlatList en todo el proyecto; menús crece sin límite | FlatList o SectionList, sin anidarla en un ScrollView del mismo eje | M | #codex | #antigravity CP-20, CP-21 (gfxinfo) |
| APP-11 | P2 | Errores | `app/menus.tsx:222`, `components/forms/form01-actividad.tsx:80`, falta `app/+not-found.tsx` | Un error de "cargar más" borra la lista; `volver()` sin fallback en form01; no hay ruta 404 | Errores recuperables, `+not-found` y destino seguro en form01 (coordinar con APP-3) | M | #codex | #antigravity CP-05, CP-21, CP-26 |

**Descartados o rebajados:**
- `markActivity` en el View raíz: ya limita la escritura a una vez cada 15 s, así que no es un problema real.
- `value` sin memo en `OnboardingProvider`: lo cubre el React Compiler, que está activo.
- Lecturas de AsyncStorage por petición: el coste es real pero menor (P3).

**Ya registrados en el Tablero** (con evidencia nueva de Antigravity): T-9 (14 `console.*` sin `__DEV__`), T-18 (manifiesto), T-27, T-31 y T-32. También se encontró código muerto en `perfil.tsx`, el texto "Cuna" en form05 y `null` en el calendario (T-5).

## Top 5 (orden de ejecución)

| Orden | Tarea | Mejora esperada | Prueba que lo confirma |
|---|---|---|---|
| 1 | APP-2 | Ninguna pantalla queda cargando para siempre; control-calórico pasa de 6 a 3 peticiones y progreso de 2 a 1 | CP-15, CP-22, CP-27 (modo avión) |
| 2 | APP-1 | mi-plan pasa de 12-16 peticiones a 3 o menos al abrir, y de 22-30 a 2 o menos al marcar una comida | CP-11, CP-12 (contar peticiones en los logs de Render) |
| 3 | APP-3 | Tras cerrar sesión o terminar el onboarding, Back no vuelve a pantallas privadas ni a formularios; un deep link sin sesión lleva al login | CP-08, CP-25, CP-26, CP-28 |
| 4 | APP-5 + API-46 | La primera apertura tras un rato sin uso deja de dar error de timeout | CP-01 y CP-03 tras 16 min sin tráfico |
| 5 | APP-6 | El catálogo de ejercicios se descarga una vez por sesión y no hay recarga en bucle | CP-14, CP-20 |

## Dependencias del API (se resuelven en rest-api)

| Necesidad de la app | Tarea en rest-api | ¿Bloquea? |
|---|---|---|
| Arranque en frío de Render free | API-46 (decisión: plan pagado o ping) | APP-5 solo mitiga |
| `me/active` lento o con 500 | API-45 (y API-38) | No; APP-1 reduce la carga |
| Estados de comidas de varios días en una llamada | API-50 (endpoint de rango, aditivo) | APP-1 funciona sin él; con él, menos peticiones |
| 429 por el límite de 200 peticiones por IP | API-48 (medir después de APP-1) | No |
| Logout que no revoca si el access token venció | API-52 (relacionado con T-10) | No |
| `/foods?limit=500` | API-53 mantiene 500 durante la transición | No |
| Editar perfil del paciente / borrar foto huérfana | T-34 y T-21 (ya registradas) | Sí, para esas funciones |

---

## Plan de pruebas (APK release, emulador Pixel 7 Pro)

Lo ejecuta Richard con agy. Mide siempre **antes y después** de cada arreglo, en el mismo emulador y con el mismo usuario de prueba.

> Recompila el APK antes de empezar: cambiaron app.json y las dependencias. Si el backend sigue en Render free, anota si la prueba fue **en frío** (más de 15 min sin tráfico) o **en caliente**.

### Cómo medir

| Qué | Cómo (release) |
|---|---|
| Arranque de la app | `adb shell am start -W com.ravivanco199.dkfittmobile/.MainActivity` → `TotalTime` |
| Tiempo hasta ver datos por pantalla | `adb shell screenrecord` y medir desde el toque hasta que desaparece el indicador de carga |
| Peticiones por apertura y su duración | Logs de Render (morgan `combined`) filtrando la IP del emulador, o mitmproxy. En release `console.*` está en silencio |
| Frames caídos en scroll | `adb shell dumpsys gfxinfo com.ravivanco199.dkfittmobile reset` → 10 s de scroll → `dumpsys gfxinfo` (meta: menos de 5 % janky y p95 por debajo de 16.6 ms) |
| Memoria | `adb shell dumpsys meminfo com.ravivanco199.dkfittmobile`: al entrar a home, tras recorrer 3 veces las 4 pestañas y tras abrir menús (3 páginas) |
| Errores | `adb logcat *:E ReactNativeJS:V AndroidRuntime:E` durante toda la sesión |
| Solo en dev | Perf Monitor (FPS de UI y JS) y React DevTools Profiler |

**Metas tras los arreglos:**

| Pantalla o acción | Peticiones hoy | Meta |
|---|---|---|
| home | 3 | ≤ 3 |
| mi-plan al abrir | 12-16 | ≤ 3 |
| Marcar una comida | 22-30 | ≤ 2 |
| control-calórico | 6 | ≤ 3 |
| progreso | 2 | 1 |
| ejercicios/[deporte] viniendo de /ejercicios | 1-N | 0 (caché) |

### Casos

**Arranque y acceso**
- **CP-01 Arranque en frío sin sesión.** Debe ir al login, sin pantalla blanca y con el splash oculto en menos de 2 s. Mide `TotalTime`.
- **CP-02 Login inválido.** Debe salir un solo Alert legible, sin JSON interno (T-12, T-16).
- **CP-03 Login válido con 3 cuentas.** Sin formulario va a form01; con módulo habilitado va a mi-plan; si no, a home. Mide `POST /auth/login` en frío y en caliente. Abre y cierra el teclado para ver saltos (H-15).
- **CP-04 Registro y selector de fecha.** Tras registrarse vuelve al login sin sesión. Back desde el registro vuelve al login.

**Onboarding**
- **CP-05 Botón `<` en form01 tras entrar con replace.** Hoy no hace nada (APP-11).
- **CP-06 form01 a form07 completo.** Comprueba que el botón Continuar se ve en form03 y form06 (`marginTop: 300`). Al finalizar se hacen 3 peticiones en serie. Mide el tiempo hasta la pantalla de carga.
- **CP-07 Volver de form04 a form02 y avanzar.** Los valores deben conservarse.
- **CP-08 Iniciar antes de que termine la animación, y Back en home tras el onboarding.** Hoy vuelve a form06; tras APP-3 no debe hacerlo.

**Home y mi-plan**
- **CP-09 home.** Mide el tiempo hasta ver datos, cuenta las peticiones (hoy 3) y mira gfxinfo en scroll.
- **CP-10 Campana de citas.** Comprueba si repite `/appointments/me`. El fondo y Back cierran el modal.
- **CP-11 Abrir mi-plan (crítico).** Mide el tiempo hasta que desaparece "Preparando tu plan…" y cuenta las peticiones (hoy 12-16).
- **CP-12 Expandir receta y marcar ✓ y ✗ (crítico).** Cuenta las peticiones de un solo toque (hoy 22-30). El cambio debe persistir y el anillo de home debe actualizarse.
- **CP-13 Fin de semana y días distintos de hoy.** Debe salir la tarjeta de día bloqueado y los botones ✓ y ✗ deshabilitados.
- **CP-14 Pestaña Ejercicios y "Cambiar ejercicios".** Comprueba que `/exercise-tracking/today` no se llama dos veces (APP-6) y que se respeta el límite diario.

**Control calórico, datos médicos y resto**
- **CP-15 Abrir control-calórico (crítico).** Mide el tiempo cargando y cuenta las peticiones (hoy 6).
- **CP-16 Peso.** Prueba "75,5", "10", "75.5" y un segundo registro el mismo día (409). Los mensajes deben ser claros y el peso debe aparecer en progreso.
- **CP-17 Cámara y galería, y análisis con IA.** Prueba con permisos (APP-8). Mide upload, analyze, recomendaciones, registrar y descartar, y la memoria antes y después.
- **CP-18 datos-médicos.** Cuenta las peticiones (hoy 3 en serie). Verifica que no diga "Hombre" a una paciente (APP-7). Mide gfxinfo.
- **CP-19 Modal "Agregar alimento".** Escribe 8-10 letras rápido y bórralas: la escritura debe seguir fluida.
- **CP-20 /ejercicios → 2 deportes → volver.** Cuenta los `GET /exercises` (hoy se repiten), mira gfxinfo y la memoria de gráficos.
- **CP-21 /menus.** Carga 3 páginas, expande 3 recetas, haz pull-to-refresh y repite "cargar más" sin red (hoy borra la lista).
- **CP-22 /progreso.** Hoy hace 2 peticiones; la meta es 1.
- **CP-23 perfil, perfil-editar y biom-editar.** Comprueba que la edad no sale NaN, la zona segura inferior y el cierre de sesión.

**Navegación transversal**
- **CP-24 Barra inferior.** Haz Home → Mi plan → Datos → Perfil → Home y toca dos veces la pestaña activa. Cuenta remontajes y peticiones.
- **CP-25 Back de Android.**
  - home → control-calórico → Perfil → perfil-editar y luego Back repetido: anota el recorrido.
  - Cerrar sesión y luego Back en el login: hoy vuelve a una pantalla privada; no debe hacerlo.
- **CP-26 Deep links, con la app cerrada y en segundo plano:**
  - `adb shell am start -a android.intent.action.VIEW -d "dkfittmobile://home"` (con sesión)
  - `… -d "dkfittmobile://datos-medicos"` (sin sesión: debe ir al login, T-19 y APP-3)
  - `… -d "dkfittmobile://ejercicios/gimnasio"` y luego Back (debe ir a /ejercicios, T-7)
  - `… -d "dkfittmobile://ruta-inexistente"` (debe mostrar +not-found, APP-11)
  - En todos, el splash debe ocultarse (T-6).
- **CP-27 Modo avión.** Recorre home, mi-plan, control-calórico, datos-médicos, menús, ejercicios, progreso y perfil. Ninguna pantalla debe quedarse cargando para siempre (APP-2), la sesión no debe cerrarse (T-13) y debe haber un botón Reintentar. Después quita el modo avión y reintenta.
- **CP-28 Sesión vencida.**
  - Inactividad de más de 10 min: lleva al login, y Back no vuelve a una pantalla privada.
  - Token vencido con actividad reciente: un solo `POST /auth/refresh`. Si el refresh falla: `clearUserData` y login.
  - Cuenta A → salir → cuenta B: no debe quedar ningún dato de A (T-14).
