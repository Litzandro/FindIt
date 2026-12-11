# Verificación de FindIt

## Flujo funcional

Usa dos cuentas diferentes (A y B) en dos navegadores o en un navegador y un teléfono. Inicia Supabase y aplica las migraciones antes de probar.

1. A publica un objeto encontrado, añade una foto y selecciona su lugar, categoría y zona. Comprueba que permanece al recargar y que la fecha y hora del hallazgo no se pueden editar; al publicar se usa la hora del servidor en Honduras.
2. B busca el objeto, abre el detalle y comprueba la foto, título, ubicación, fecha y nombre público del autor.
3. B envía una solicitud con una descripción que permita demostrar la propiedad. Comprueba que aparece en Solicitudes y que no se puede duplicar.
4. A entra en Mis casos, revisa la solicitud y la acepta o rechaza. Verifica el estado desde B.
5. A abre el chat de una solicitud aceptada, o B usa Enviar mensaje en Detalle. Envía mensajes en ambas direcciones y verifica que persisten y que aparecen en Notificaciones, en el contador de Mensajes y en la campana antes de abrir el chat. En escritorio la lista no debe abrir automáticamente el primer chat. Al leerlo, debe desaparecer su contador sin borrar el aviso del historial. Comprueba también que los mensajes recibidos en una pestaña o pantalla no enfocada no se marquen automáticamente como leídos.
6. A marca el objeto como recuperado. Comprueba que pasa a Cerrados, desaparece del catálogo abierto y cambia el contador del perfil.
7. B publica un objeto perdido que coincide en categoría y lugar con otro encontrado. Comprueba las posibles coincidencias.
8. Edita nombre, foto, teléfono y comunidad. Verifica que se mantienen al cerrar sesión y volver a entrar. Verifica el cambio de correo según la configuración Auth; no debe aparecer un botón de cambio de contraseña en el perfil. Comprueba el registro con contraseña y confirmación diferentes y la recuperación desde el inicio de sesión.
9. Cambia el modo oscuro desde la cabecera o el perfil; recarga y verifica la preferencia.
10. Prueba el ancho de escritorio y el ancho de móvil: sidebar en escritorio, barra inferior en móvil, detalle y reclamación en una o dos columnas según corresponda, mensajes con panel doble en escritorio y chat individual en móvil.
11. Interrumpe la conexión y comprueba los estados de carga, error y reintento. Prueba campos obligatorios, fechas futuras, imágenes demasiado grandes y mensajes vacíos.
12. Con una tercera cuenta C, verifica que no puede leer solicitudes o chats de A y B ni modificar sus publicaciones. Ejecuta también `npm run db:test`.

## Alcance

Las coincidencias son sugerencias por categoría y lugar, no certificaciones de propiedad. Las notificaciones muestran solicitudes y el último mensaje recibido de cada conversación, con contador de no leídos; no se envían avisos del sistema operativo. El catálogo de lugares y categorías sigue siendo el original. La zona escrita por el usuario se guarda en la publicación, no modifica el catálogo global. La entrega de correo depende de la configuración de la instancia Supabase.

## Validaciones de esta entrega

- TypeScript: comprobación sin errores, también con `--noUnusedLocals --noUnusedParameters`.
- Exportaciones Expo web, Android e iOS: completadas (`expo export --platform all --no-bytecode`). Las exportaciones nativas contienen JavaScript, sin bytecode Hermes; no equivalen a una prueba en un teléfono físico.
- Pendientes: prueba interactiva de navegador (acceso local bloqueado), comparación visual píxel a píxel, ejecución de migraciones y pgTAP contra Supabase (Docker no disponible), y ESLint (configurado; dependencias no instaladas por registro npm inaccesible en el entorno de revisión; ejecutar `npm run lint:setup` y `npm run lint`).
