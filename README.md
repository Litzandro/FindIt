# FindIt — Web y móvil

## ¿Qué es FindIt?

**FindIt** es una aplicación para publicar y buscar objetos perdidos o encontrados. Facilita la identificación de objetos, el envío de solicitudes de recuperación y la coordinación de entregas entre los usuarios.

Está desarrollada con **Expo SDK 57, React Native, Expo Router, TypeScript y Supabase**. Las dos plataformas comparten la lógica de negocio y la base de datos, y adaptan la interfaz al tamaño de la pantalla. Se conserva Inter, la paleta Teal + Warm Ivory + Orange, el logotipo con geometría uniforme para ambos temas y los esqueletos animados de carga.

## ¿Cómo funciona?

- **Inicio:** catálogo de publicaciones reales, búsqueda y filtros. Los visitantes consultan una vista previa flotante sin abandonar la pantalla; las acciones privadas requieren iniciar sesión.
- **Publicar:** registro de objetos perdidos o encontrados, con categoría, lugar, zona, fecha y hasta cinco fotos. Los hallazgos registran fecha y hora automáticamente al publicarse (hora de Honduras); las pérdidas permiten elegir la fecha.
- **Detalle y reclamar:** datos del objeto, autor y solicitud de recuperación con prueba de propiedad.
- **Mis casos:** publicaciones activas y cerradas, solicitudes recibidas y enviadas, posibles coincidencias por lugar y categoría, aprobación/rechazo de solicitudes y cierre de casos.
- **Mensajes:** conversaciones privadas entre interesados y autores, historial persistente y marcas de lectura. En web se muestran en dos paneles; en móvil se abren en la pantalla de chat. El chat incorpora compositor compacto, imágenes privadas, respuestas, indicadores y fecha de mensajes.
- **Mi perfil:** estadísticas reales, edición de nombre, teléfono, comunidad, foto y correo. El registro exige confirmar la contraseña; la recuperación se realiza desde el inicio de sesión.
- **Notificaciones, configuración y ayuda:** avisos dentro de la aplicación, preferencias de apariencia y guía de uso. El modo oscuro se guarda en el dispositivo; los cambios de tema tienen una transición breve y mantienen la distribución del menú lateral.

Las publicaciones se actualizan cada 15 segundos. Los mensajes y casos se actualizan mediante Supabase Realtime, con consulta de respaldo cada 30 segundos. Las alertas de mensajes permanecen en Notificaciones aunque se lean; el contador disminuye al abrir el chat correspondiente. No se utilizan registros ficticios en los módulos autenticados. El backend limita las operaciones al propietario o participante autorizado mediante RLS. Los archivos de fotos y avatares se almacenan en un bucket público: no se deben subir datos privados o imágenes sensibles. Las notificaciones son persistentes; los avisos del navegador requieren permiso y la aplicación abierta. No hay push nativo.

## Recuperación y coordinación de entregas

- El autor de un hallazgo revisa la prueba de propiedad en **Mis casos → Solicitudes**. Solo puede aceptar una recuperación por objeto. Puede pedir evidencia adicional, rechazar o cancelar una recuperación antes de la confirmación física.
- Una solicitud aceptada habilita **Coordinar entrega**. Cualquiera de las dos personas selecciona un lugar público, indica el punto de encuentro y elige la fecha y hora (Honduras) mediante los selectores. La contraparte recibe una notificación y puede aceptar o sugerir otro encuentro. Cambiar la propuesta requiere una nueva aceptación y reemplaza el código anterior.
- Tras recibir el objeto, ambos participantes confirman por separado. El código de seis dígitos es opcional; nunca debe compartirse antes de la entrega. El caso y el objeto perdido vinculado se cierran al confirmar ambos, si corresponde. No se permite reprogramar o cancelar después de una primera confirmación.
- El detalle diferencia las acciones del autor y las del visitante. **Gestionar mi publicación**, **Publicaciones relacionadas**, **Información recibida** y **Más opciones** son secciones desplegables. Archivar no registra una recuperación; marcar recuperado manualmente se reserva para casos sin entrega aceptada.
- **Actualización obligatoria para esta versión:** aplicar `20261210000100_refine_recovery.sql` desde `backend` (`npm run db:migrate` local o `npx supabase db push` si el proyecto en nube está vinculado). No es necesario reiniciar o borrar la base de datos. Si hay varias solicitudes aceptadas de versiones anteriores para un mismo objeto, revisar y cancelar las incorrectas antes de completar la recuperación.

## Cómo ejecutar FindIt

**Requisitos:** Node.js y npm, Docker en funcionamiento si se usa Supabase local, y un navegador o un dispositivo compatible con la versión de Expo del proyecto.

### 1. Iniciar y actualizar Supabase local

Desde la carpeta `FindIt/backend`:

```bash
npm ci
npm run db:start
npm run db:migrate
npm run db:status
```

Las migraciones `20261207000100_integrate_findit_modules.sql` y `20261207000200_fix_found_time_and_realtime.sql` amplían la base existente sin reiniciarla ni borrar las publicaciones o perfiles. La segunda protege la fecha y hora del hallazgo y habilita Realtime. Los hallazgos históricos conservan su fecha original y no se les asigna una hora ficticia. En una instalación nueva, el arranque de Supabase local aplica las migraciones y `seed.sql`. Si ya existía una base pero no tiene los catálogos, ejecuta el contenido de `backend/supabase/seed.sql` en su editor SQL. No uses `db:reset` para actualizar una base que contiene datos que deseas conservar.

Si utilizas una instancia remota de Supabase, aplica las migraciones pendientes a esa instancia desde la CLI de Supabase (`supabase db push` tras vincular el proyecto correcto) y comprueba que los catálogos de `seed.sql` están cargados. Haz una copia de seguridad antes de migrar producción.

### 2. Configurar y ejecutar el frontend

En `FindIt/frontend`, crea un archivo `.env` a partir de `.env.example` (también puedes reutilizar el `.env` de tu proyecto original) y configura la URL y clave pública de tu instancia:

```env
EXPO_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICA
```

En un dispositivo físico, usa la IP local de la computadora que ejecuta Supabase en lugar de `127.0.0.1`. Ambos equipos deben estar en la misma red. No utilices claves secretas o de servicio en el frontend.

Desde la carpeta `FindIt/frontend` ejecuta:

```bash
npm ci
npx expo start
```

- **Web:** presiona `w` en la terminal.
- **Móvil:** abre el proyecto con un cliente Expo compatible o un desarrollo nativo. Usa la misma red que el servidor local.

Detén el servidor con **Ctrl + C**.

### 3. Configuración opcional de correo

Para confirmar cuentas, recuperar contraseñas, cambiar correo, configura las URLs de redirección de Supabase Auth. Incluye la URL web de FindIt con `/auth-callback` y su variante `?recovery=1`, y para una compilación nativa incluye `findit://auth-callback` y su variante de recuperación. En desarrollo usa la URL que genera `expo-linking` para tu cliente. Las confirmaciones y recuperaciones PKCE deben abrirse en el mismo navegador o dispositivo que inició la operación. En local, comprueba los correos en la bandeja de pruebas de Supabase que aparece en `db:status`.

El inicio de sesión utiliza únicamente correo y contraseña. Si activaste Google en tu instancia remota, puedes deshabilitar ese proveedor desde Supabase Auth.

## Verificaciones

Desde `frontend`:

```bash
npm run typecheck
npm run lint
npx expo export --platform web
```

ESLint 9.39.5 está fijado tanto en package.json como en package-lock.json; no hay que instalarlo por separado.

Desde `backend`, con Supabase local iniciado:

```bash
npm run db:lint
npm run db:test
```

Las pruebas de seguridad de `backend/supabase/tests/database/` usan transacciones aisladas. Consulta `docs/PRUEBAS.md` para verificar el flujo de recuperación de extremo a extremo con dos usuarios y las dos interfaces.

## Actualización de colaboración (9 de diciembre de 2026)

Esta versión añade solicitudes con evidencia privada e historial, perfiles de comunidad, vinculación de publicaciones, guardados, alertas, notificaciones persistentes, mensajes con imágenes/respuestas/lecturas, coordinación de entrega y confirmación bilateral, reportes, bloqueo y panel de moderación. Las fotos adicionales se almacenan junto con la publicación; los borradores de texto se guardan localmente. Los filtros de fecha usan AAAA-MM-DD. Las notificaciones del navegador funcionan con permiso y con FindIt abierto; **no hay push nativo ni push con la aplicación cerrada**. El entorno de trabajo no permitió instalar `expo-notifications` ni configurar credenciales y servicio de entrega push.

### Instalación de esta actualización

1. Haz una copia de seguridad de la base de datos y conserva tu `.env` original. Este ZIP no contiene credenciales, `node_modules` ni archivos temporales de Supabase.
2. En `backend`, ejecuta `npm ci`, `npm run db:start`, `npm run db:migrate` y `npm run db:status`. Si ya usas Supabase remoto, aplica únicamente las migraciones pendientes del proyecto correcto con `npx supabase db push` (previa vinculación y copia de seguridad). No uses `db:reset` en una base con datos. En instalación nueva se ejecuta `seed.sql` para los catálogos iniciales.
3. En `frontend`, ejecuta `npm ci` y copia el `.env` anterior, o crea `.env` según `.env.example`. Para un dispositivo físico utiliza la IP local de tu equipo en vez de localhost si el servidor es local.
4. Ejecuta `npx expo start --clear`, pulsa `w` para web o abre el proyecto en un cliente móvil compatible con SDK 57. Si el cliente no es compatible, usa una compilación de desarrollo.
5. Para lint, ejecuta `npm run lint`. ESLint ya está fijado a 9.39.5.

### Moderación

El administrador de Supabase asigna el atributo `findit_moderator: true` en **app_metadata** de la cuenta autorizada, no en user_metadata. El usuario debe cerrar sesión y volver a iniciar para refrescar el JWT. Configuración > Panel de moderación permite revisar o descartar reportes. No concede permisos administrativos de Supabase ni elimina contenido automáticamente.

### Alcance de comprobación

TypeScript pasó con el SDK y las dependencias incluidas en el ZIP original. No se validó una instancia real de Supabase (Docker/PostgreSQL no disponibles), ni se completó la exportación web ni la ejecución de ESLint. No desplegar en producción sin probar la migración y el flujo con dos cuentas. Consulta `docs/PRUEBAS-COLABORACION.md`.

## Corrección de acceso de visitantes (10 de diciembre de 2026)

En web, los visitantes abren una ficha flotante desde el index, sin navegar fuera de `/`. Si intentan acceder directamente a una ruta privada (incluidas `/detalle`, `/reclamar` y `/vista-previa`), se comprueba la sesión y se reemplaza la ruta por `/` si no hay usuario. Las pantallas de cuenta y el callback de autenticación siguen disponibles. Tras iniciar sesión desde la ficha flotante se abre el detalle completo. En móvil se conserva el flujo anterior. El catálogo público no muestra las acciones privadas de navegación. La vista previa limita lo mostrado en la interfaz; no cambia las políticas de lectura de publicaciones de Supabase. No hay nuevas migraciones.

### Probar la versión móvil en Windows

- Instala Android Studio y crea un dispositivo virtual en Device Manager (por ejemplo, un Pixel). Inícialo.
- Desde `frontend`, con las dependencias instaladas, ejecuta `npx expo start --clear` y pulsa `a`. Necesitas una versión de Expo Go compatible con SDK 57; consulta https://expo.dev/go. Si no está disponible, instala el cliente de desarrollo con `npx expo install expo-dev-client`, compílalo con `npx expo run:android` y usa `npx expo start --dev-client`.
- Si Supabase está en la misma computadora y utilizas el emulador oficial de Android Studio, configura `EXPO_PUBLIC_SUPABASE_URL=http://10.0.2.2:54321` en el `.env` de frontend. Para un teléfono físico usa la IPv4 de tu PC en la misma red Wi-Fi y permite el acceso al puerto de Supabase en el firewall. Si usas Supabase en la nube no cambies la URL.
- En un teléfono Android también puedes instalar Expo Go y escanear el QR mostrado por `npx expo start --clear` si el SDK es compatible.

### Prueba de regresión

1. En una ventana de incógnito abre el inicio, selecciona una tarjeta y confirma que se abre la vista previa sin barra lateral privada.
2. Abre el catálogo público, selecciona una tarjeta y comprueba el mismo resultado.
3. En web, abre directamente `/detalle?id=ID_REAL` y `/reclamar?id=ID_REAL` sin sesión: deben redirigirse al index. En móvil se conserva la vista previa anterior.
4. Desde la vista previa inicia sesión y comprueba que se abre el detalle del objeto y funcionan sus acciones.
5. Repite los pasos en Android. Cierra sesión y vuelve a abrir un enlace directo; el detalle privado no debe montarse.

TypeScript pasó sin errores con las dependencias del proyecto original. La exportación web no terminó en el entorno de revisión y las pruebas de navegador y móvil con Supabase activo se deben realizar localmente.

### Revisión de inicio, apariencia y mensajes

El inicio público conserva sus diseños originales web y móvil, con distribución corregida para pantallas estrechas, acceso al catálogo y vista previa flotante. El selector de apariencia usa los mismos iconos en el inicio, acceso, catálogo y marco privado. Mensajes muestra estados vacíos diferenciados. La pestaña web usa el título FindIt y un favicon de lupa. No requiere nuevas migraciones ni dependencias. Consultar `docs/PRUEBAS-GENERALES.md` para las pruebas de aceptación de todos los módulos.

## Corrección de arranque y acceso web

- Los botones de acceso usan navegación directa de Expo Router, sin `Link asChild` con arreglos de estilos.
- ESLint 9.39.5 y su dependencia @eslint/js coinciden en el lockfile. Se verificó `npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund`; la descarga real de paquetes requiere acceso a npm.
- Todas las pantallas privadas web esperan la sesión antes de montar su contenido; sin sesión redirigen a `/`. El inicio, el formulario de cuenta y el callback de autenticación siguen disponibles. No se modificaron migraciones ni RLS.
- Consulta `docs/PRUEBAS-CORRECCION.md`.

### Ajustes del index, filtros y notificaciones

Se restaura el diseño público anterior. Los filtros se abren en un panel lateral derecho en web de escritorio y en un panel inferior desplazable en móvil o web compacta. No ocupan espacio en el catálogo cuando están cerrados. El botón Filtros indica cuántos grupos de criterios están activos; el panel muestra la cantidad de resultados en tiempo real. Cerrar el panel conserva los criterios. Limpiar filtros restablece también la búsqueda, como en la versión anterior. La acción de marcar todas las notificaciones como leídas está separada de las pestañas Todas y Sin leer, junto al encabezado (Leer todo en pantallas pequeñas). No hay cambios en dependencias, Supabase ni rutas privadas. Ver `docs/PRUEBAS-AJUSTES-VISUALES.md`.
