# Auditoria de historias de usuario - DK FITT Mobile

## Conclusion general

Las historias del documento `Historias-Usuario-Movil.docx` no son exactamente las mismas que el proyecto movil implementado. Si hay una coincidencia fuerte en autenticacion, onboarding, visualizacion de plan, control calorico, peso, progreso, ejercicios y registro de consumos adicionales. Sin embargo, varias historias quedaron como alcance parcial o no se evidencian en el codigo actual.

La aplicacion implementada es una app movil Expo/React Native para pacientes de DK FITT. Consume una API mediante Axios, guarda sesion con `AsyncStorage`, registra el perfil inicial del paciente, consulta evaluacion clinica, muestra plan nutricional activo, permite seguimiento de comidas y ejercicios, registra peso diario, estima calorias desde imagenes y muestra progreso.

## Fuentes revisadas

- Documento base: `C:/Users/USUARIO/Documents/ESPE/TESIS/Historias-Usuario-Movil.docx`
- Proyecto auditado: `C:/Users/USUARIO/Desktop/dk-fitt-mobile`
- Rutas principales revisadas:
  - `src/app/auth/login.tsx`
  - `src/app/auth/register.tsx`
  - `src/app/home.tsx`
  - `src/app/mi-plan.tsx`
  - `src/app/control-calorico.tsx`
  - `src/app/progreso.tsx`
  - `src/app/perfil.tsx`
  - `src/app/datos-medicos.tsx`
  - `src/app/ejercicios/index.tsx`
  - `src/app/formularios/form01.tsx` a `src/app/formularios/form07.tsx`
- Servicios principales revisados:
  - `src/services/auth.service.ts`
  - `src/services/profile.service.ts`
  - `src/services/nutrition-plan.service.ts`
  - `src/services/plan.service.ts`
  - `src/services/calorie.service.ts`
  - `src/services/calorie-control.service.ts`
  - `src/services/exercise.service.ts`
  - `src/services/intake-image.service.ts`
  - `src/services/appointments.service.ts`

## Resumen de coincidencia

| Estado | Cantidad | Criterio |
| --- | ---: | --- |
| Implementadas | 35 | La funcionalidad aparece en pantallas y servicios del proyecto. |
| Parciales | 9 | Existe una parte, pero no cumple exactamente la regla del documento. |
| No evidenciadas | 3 | No se encontro una implementacion clara en el codigo movil. |

## Auditoria contra el documento

| ID | Historia del documento | Estado en el proyecto | Evidencia / observacion |
| --- | --- | --- | --- |
| HUM-01 | Registro de usuario | Implementada | `auth/register.tsx` usa `authService.register` contra `/auth/register`. |
| HUM-02 | Inicio de sesion | Implementada | `auth/login.tsx` usa `authService.login`, guarda tokens y usuario. |
| HUM-03 | Formulario inicial de perfil | Implementada | Flujo `form01` a `form07` y `profileService.saveOnboardingProfile`. |
| HUM-04 | Registro de actividad fisica | Implementada | `Form01` guarda `nivel_actividad_fisica`. |
| HUM-05 | Registro de condiciones medicas | Implementada | `Form02` guarda `condicion_medica` y la envia como condicion. |
| HUM-06 | Registro de alergias e intolerancias | Implementada | `Form03` guarda `alergias_intolerancias`. |
| HUM-07 | Registro del objetivo del paciente | Implementada | `Form04` guarda `objetivo`. |
| HUM-08 | Registro de deporte o actividad fisica | Implementada | `Form07` guarda `deporte`. |
| HUM-09 | Registro de preferencias alimenticias | Implementada | `Form05` y `datos-medicos.tsx` trabajan alimentos preferidos. |
| HUM-10 | Registro de restricciones alimenticias | Implementada | `Form06` y perfil envian restricciones/alimentos restringidos. |
| HUM-11 | Sincronizacion del formulario con plataforma web | Implementada | `PUT /patient-profile/me` sincroniza el perfil con backend. |
| HUM-12 | Bloqueo inicial de Mi Plan | Implementada | `home.tsx` bloquea accesos sin evaluacion; `mi-plan.tsx` valida `modulo_habilitado`. |
| HUM-13 | Habilitacion por fecha de inicio | Parcial | El tipo contempla `fecha_inicio`, pero la UI valida principalmente `modulo_habilitado` y plan activo. |
| HUM-14 | Visualizacion del estado de Mi Plan | Implementada | Home muestra estados como pendiente, plan activo y bloqueo. |
| HUM-15 | Visualizacion del plan nutricional | Implementada | `mi-plan.tsx` carga plan activo y semanas del backend. |
| HUM-16 | Visualizacion de menus semanales | Implementada | `mi-plan.tsx` muestra dias/semanas del plan nutricional. |
| HUM-17 | Cinco tiempos de comida | Implementada | `plan.service.ts` normaliza desayuno, media manana, almuerzo, media tarde y cena. |
| HUM-18 | Receta, ingredientes y preparacion | Implementada | `loadDishDetails` consulta `/dishes/:id`; la pantalla expande receta/ingredientes/preparacion. |
| HUM-19 | Visualizacion de modulos | Parcial | Home muestra Mi Plan, Menus, Ejercicios, Control Calorico y Progreso; Menus va a proximamente. |
| HUM-20 | Modulo Menus | Parcial | Existe acceso visual, pero redirige a `proximamente`; no hay catalogo funcional completo. |
| HUM-21 | Modulo Ejercicios | Implementada | `ejercicios/index.tsx` consulta `/exercises` y agrupa por deporte. |
| HUM-22 | Ejercicios recomendados segun perfil | Implementada | `mi-plan.tsx` y `exercise.service.ts` gestionan ejercicios asignados/recomendados. |
| HUM-23 | Visualizacion anticipada de ejercicios | Implementada | `mi-plan.tsx` permite ver ejercicios por dia del plan. |
| HUM-24 | Restriccion diaria de cumplimiento alimenticio | Implementada | Acciones de comidas se deshabilitan si no es el dia actual. |
| HUM-25 | Calculo de requerimiento calorico diario | Parcial | La app muestra calorias de evaluacion clinica/backend; el calculo no ocurre plenamente en el cliente. |
| HUM-26 | Distribucion de macronutrientes | Implementada | Home y Control Calorico muestran proteinas/carbohidratos/grasas desde evaluacion. |
| HUM-27 | Recomendacion automatica de menus | Parcial | Hay generacion local/fallback y plan activo; la personalizacion final depende del backend. |
| HUM-28 | Menus coherentes con condiciones/restricciones | Parcial | El onboarding envia restricciones, pero no se evidencia una validacion movil que garantice exclusion. |
| HUM-29 | Recomendacion automatica de ejercicios | Implementada | `fetchExerciseRecommendations` usa calorias y devuelve recomendaciones. |
| HUM-30 | Registro de peso diario | Implementada | `saveDailyWeight` envia `POST /weight-records`. |
| HUM-31 | Visualizacion de progreso | Implementada | `progreso.tsx` muestra grafica, estadisticas y resumen. |
| HUM-32 | Consumo calorico diario | Implementada | Home y Control Calorico muestran consumo acumulado. |
| HUM-33 | Control diario de calorias | Implementada | Se muestran meta, consumidas, restantes y exceso. |
| HUM-34 | Descuento/calculo por comidas completadas | Implementada | `saveMealTracking` y dashboard actualizan el consumo de comidas del plan. |
| HUM-35 | Estado visual de cada comida | Implementada | Tarjetas de comida muestran pendiente, realizada y no realizada. |
| HUM-36 | Registro de alimentos adicionales | Implementada | `registerAdditionalIntakeFromEstimate` registra consumo adicional. |
| HUM-37 | Captura de imagen de alimento adicional | Implementada | `expo-image-picker` permite camara o galeria. |
| HUM-38 | Estimacion calorica de alimento adicional | Implementada | `estimateMealFromUploadedImage` analiza imagen y devuelve calorias/macros. |
| HUM-39 | Confirmacion de consumo adicional | Implementada | La pantalla confirma o descarta el consumo antes de consolidarlo. |
| HUM-40 | Suma calorica por consumo adicional | Implementada | Al confirmar, refresca dashboard y suma al total diario. |
| HUM-41 | Recomendacion compensatoria por exceso calorico | Implementada | Se piden recomendaciones de ejercicio segun calorias estimadas. |
| HUM-42 | Alertas de comidas | No evidenciada | Existen notificaciones de citas, no recordatorios por horarios de comida. |
| HUM-43 | Calorias restantes | Implementada | Home y Control Calorico calculan y muestran `remainingCalories`. |
| HUM-44 | Actualizacion dinamica del requerimiento calorico | Parcial | Se refresca desde evaluacion/dashboard, pero no hay recalculo local por evolucion. |
| HUM-45 | Consulta de informacion personal | Implementada | `perfil.tsx` muestra datos personales y estado del formulario. |
| HUM-46 | Actualizacion del perfil inicial | Implementada | `perfil-editar.tsx` y `datos-medicos.tsx` permiten actualizar datos/habitos/preferencias. |
| HUM-47 | Estado del tratamiento nutricional | Parcial | Se muestran estados de plan/evaluacion, pero no un flujo formal pendiente/activo/seguimiento. |

## Historias de usuario realmente aplicadas en el proyecto

Estas son las historias que describen mejor lo que realmente se construyo en la app movil:

### Autenticacion y sesion

- Como paciente, quiero registrarme con mis datos personales para crear una cuenta en DK FITT.
- Como paciente, quiero iniciar sesion con correo y contrasena para acceder a mi informacion nutricional.
- Como paciente, quiero mantener mi sesion activa para no iniciar sesion cada vez que abro la app.
- Como paciente, quiero cerrar sesion para proteger mi informacion personal.

### Onboarding y perfil nutricional

- Como paciente, quiero completar un formulario inicial en varios pasos para registrar mi actividad, condiciones, alergias, objetivo, preferencias, restricciones y deporte.
- Como paciente, quiero que mis respuestas del formulario se guarden en el backend para que la nutricionista pueda revisarlas.
- Como paciente, quiero consultar mi informacion personal y nutricional para verificar que mis datos esten correctos.
- Como paciente, quiero editar mi perfil y mis datos medicos para mantener actualizada mi informacion.

### Estado del plan y pantalla principal

- Como paciente, quiero ver en el inicio los modulos principales de la app para acceder rapidamente a mi plan, progreso, ejercicios y control calorico.
- Como paciente, quiero que Mi Plan y Control Calorico se bloqueen si aun no tengo evaluacion o plan habilitado.
- Como paciente, quiero ver claramente si mi plan esta pendiente o activo.
- Como paciente, quiero ver mis calorias restantes y distribucion de macros desde el inicio.

### Plan nutricional y seguimiento de comidas

- Como paciente, quiero consultar mi plan nutricional activo para conocer las comidas asignadas.
- Como paciente, quiero ver el plan por dias para organizar mi semana.
- Como paciente, quiero ver cada comida con su tiempo, calorias y estado.
- Como paciente, quiero abrir el detalle de una comida para ver receta, ingredientes y preparacion.
- Como paciente, quiero marcar una comida como realizada o no realizada solo cuando corresponde al dia actual.
- Como paciente, quiero que el cumplimiento de comidas actualice el progreso diario y el control calorico.

### Control calorico y consumos adicionales

- Como paciente, quiero ver mi meta diaria, calorias consumidas, calorias restantes y exceso para controlar mi alimentacion.
- Como paciente, quiero registrar mi peso diario y guardar el historial.
- Como paciente, quiero tomar o subir una foto de un alimento adicional para registrar consumos fuera del plan.
- Como paciente, quiero que la app estime calorias y macronutrientes de un alimento adicional antes de confirmarlo.
- Como paciente, quiero confirmar o descartar un consumo adicional para evitar registros incorrectos.
- Como paciente, quiero que los consumos adicionales confirmados se sumen al total diario.
- Como paciente, quiero recibir sugerencias de ejercicio cuando un consumo adicional impacta mis calorias.

### Ejercicios y actividad fisica

- Como paciente, quiero consultar un catalogo de ejercicios por deporte para elegir rutinas adecuadas.
- Como paciente, quiero ver ejercicios asignados o recomendados dentro de mi plan.
- Como paciente, quiero marcar ejercicios como completados para registrar mi cumplimiento.
- Como paciente, quiero ver recomendaciones de actividad compensatoria segun calorias a compensar.

### Progreso

- Como paciente, quiero visualizar mi historial de peso en una grafica para evaluar mi evolucion.
- Como paciente, quiero ver estadisticas como ultimo peso, cantidad de registros y cambio desde el inicio.
- Como paciente, quiero consultar un resumen rapido de mi progreso para entender mi avance.

### Citas y notificaciones implementadas

- Como paciente, quiero ver notificaciones de citas para conocer mis proximas atenciones.
- Como paciente, quiero revisar el detalle de mis citas con fecha, hora, estado y nutricionista.

## Historias del documento que deben ajustarse

Estas historias deberian corregirse si el documento debe reflejar exactamente la app actual:

- HUM-13: cambiar a "habilitacion por plan activo/modulo habilitado" o implementar validacion real por `fecha_inicio`.
- HUM-20: marcar Menus como pendiente o implementar el catalogo funcional.
- HUM-25: aclarar que el requerimiento calorico viene de evaluacion clinica/backend, no del calculo local de la app.
- HUM-27 y HUM-28: especificar si la recomendacion automatica de menus se hace en backend; en la app movil solo se consume/muestra el resultado.
- HUM-42: cambiar por notificaciones de citas o implementar recordatorios de comida.
- HUM-44: aclarar que la actualizacion depende del backend/evaluacion clinica, no de una recalculacion automatica local.
- HUM-47: definir estados exactos del tratamiento y mostrarlos formalmente en UI si se requiere cumplimiento literal.

## Observaciones tecnicas de auditoria

- El proyecto tiene fuerte dependencia del backend para plan nutricional, evaluacion clinica, comidas, imagenes, ejercicios, peso y citas.
- La app maneja fallbacks locales en algunos servicios, especialmente plan/calorias, para evitar pantallas vacias durante desarrollo o errores de API.
- El modulo Menus existe como acceso visual desde Home, pero no esta implementado como catalogo funcional.
- Las notificaciones implementadas corresponden a citas; no se encontro una agenda de alertas por horarios de desayuno, media manana, almuerzo, media tarde y cena.
- El seguimiento de comidas esta mejor implementado que en el documento original porque contempla estados `realizada`, `no realizada`, bloqueo por dia y refresco del dashboard calorico.

## Recomendacion final

Para la tesis, conviene no decir que el documento y el proyecto son identicos. La redaccion mas precisa seria:

> Las historias de usuario originales fueron usadas como base funcional del proyecto movil. Durante la implementacion se ajustaron algunos alcances: se fortalecio el control calorico, el seguimiento diario, la estimacion de alimentos por imagen, el progreso de peso y las recomendaciones de ejercicio; mientras que el catalogo de menus y las alertas de comida quedaron como funcionalidades parciales o pendientes.

