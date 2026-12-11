# Comprobaciones de la interfaz

Esta revisión se basa en FindIt-Corregido. No modifica el esquema de Supabase ni añade dependencias.

## Inicio público (web y móvil)
- Sin iniciar sesión, seleccionar un objeto en el inicio y, en web, en el catálogo de objetos recientes. Debe aparecer un modal sobre la pantalla actual, no una ruta de detalle privado.
- Comprobar que se muestran únicamente foto, título, categoría, lugar, fecha y estado público. Cerrar con X, fondo, Escape en web o botón de regreso de Android; la pantalla y sus filtros deben conservarse.
- Desde el modal, iniciar sesión o registrarse; el identificador del objeto acompaña la navegación de autenticación.
- Con sesión iniciada, las tarjetas siguen abriendo el detalle completo. En web, los enlaces directos a /detalle sin sesión redirigen a /.

## Apariencia
- Cambiar claro/oscuro en el inicio autenticado. Verificar que los botones del sidebar y el logotipo no se desplazan al cambiar el tema.
- Comprobar la transición de 180 ms, el contraste y la preferencia de movimiento reducido del sistema. Las variantes normalizadas tienen una silueta y área visible idénticas.
- Recargar y comprobar que se conserva la preferencia.

## Chat
- Abrir una conversación sin mensajes y otra con historial. Verificar el encabezado, la tarjeta del objeto, el acceso a perfil y a entrega cuando exista una solicitud aceptada o completada.
- Enviar mensajes, adjuntar una foto privada, quitarla antes del envío, responder y cancelar una respuesta. Verificar hora, separación por fecha, lectura e indicador de escritura.
- Probar las respuestas rápidas, mensajes largos, teclado en móvil, Enter/Shift+Enter en web y el desplazamiento al consultar mensajes anteriores.
- Confirmar que una conversación cerrada conserva el historial y no permite nuevos mensajes.

## Ejecución
Reutilizar el .env anterior en frontend. Si las migraciones anteriores ya se aplicaron, no hace falta ejecutar otras. Instalar dependencias con npm ci y arrancar con npx expo start --clear. Usar w para web y a para Android con un emulador o dispositivo compatible.

TypeScript: validado. Las pruebas interactivas con cuentas y Supabase deberán hacerse en el entorno configurado del proyecto. ESLint 9.39.5 está fijado en el archivo de bloqueo.
