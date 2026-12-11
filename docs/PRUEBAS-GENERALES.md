# FindIt — Lista de pruebas generales

Utilizar dos cuentas de prueba (A y B) y un entorno Supabase con las migraciones anteriores aplicadas. Realizar las pruebas web en escritorio y en anchos de 320, 390, 457, 768 y 1280 px; repetir los flujos aplicables en Android. Marcar solo después de comprobar el resultado esperado. No usar datos personales reales en las pruebas de moderación y entrega.

## 1. Inicio público y acceso
- [ ] Abrir el inicio sin sesión: encabezado, título, texto, botones y tarjetas no se superponen ni se cortan; la página permite desplazarse hasta el pie.
- [ ] Verificar las publicaciones reales, fotos, estados y el estado vacío cuando no hay objetos.
- [ ] Comprobar skeleton durante la carga y el botón Reintentar cuando falle la consulta.
- [ ] Abrir una tarjeta desde el inicio: debe aparecer la vista previa flotante, sin acceder al detalle privado.
- [ ] Cerrar el modal con X, fondo, Escape (web) o Atrás (Android) y conservar la vista anterior.
- [ ] Abrir el catálogo desde Ver objetos recientes; filtrar, abrir un modal y regresar al inicio.
- [ ] Abrir una URL directa de detalle sin sesión: solo debe mostrarse la vista pública autorizada.
- [ ] Iniciar sesión o registrarse desde el modal; verificar la redirección al objeto.
- [ ] Comprobar título FindIt y favicon de lupa en la pestaña, incluyendo recarga y navegación directa.

## 2. Autenticación y apariencia
- [ ] Registrar cuenta A y B; validar contraseña y confirmación; verificar correo si está habilitado.
- [ ] Iniciar sesión con credenciales válidas y comprobar errores con credenciales incorrectas.
- [ ] Probar recuperación de contraseña y enlace de confirmación, si están configurados en Supabase.
- [ ] Alternar tema en inicio, registro, login, catálogo y vista previa; comprobar iconos sol/luna iguales.
- [ ] Cambiar tema en zona autenticada: sidebar y logo mantienen tamaño y posiciones, transición suave y contraste legible.
- [ ] Recargar/cerrar y volver a abrir: conservar el tema; respetar movimiento reducido si está habilitado.
- [ ] Cerrar sesión, acceder a una ruta privada y comprobar que se exige autenticación.

## 3. Publicaciones, búsqueda y colaboración
- [ ] Publicar objeto perdido y objeto encontrado; validar campos obligatorios y fecha/hora automática bloqueada del hallazgo.
- [ ] Adjuntar hasta cinco fotos, usar cámara en móvil, quitar foto, guardar borrador y revisar vista previa.
- [ ] Editar publicación propia y verificar el contenido actualizado desde otra cuenta.
- [ ] Buscar por nombre y filtrar por tipo, lugar, categoría y fechas; ordenar y limpiar filtros.
- [ ] Guardar publicación, quitarla de guardados y crear/eliminar alerta de búsqueda.
- [ ] Comprobar historial de búsqueda, coincidencias de publicaciones y aviso correspondiente.
- [ ] Compartir un enlace de publicación y abrirlo desde otra sesión.
- [ ] Aportar información privada y vincular dos publicaciones relacionadas; comprobar permisos.

## 4. Solicitudes y recuperación
- [ ] Desde B reclamar un objeto de A, adjuntar evidencia privada y verificar que un tercero no puede verla.
- [ ] Revisar solicitudes recibidas/enviadas; solicitar más evidencia, corregir, cancelar y rechazar con motivo.
- [ ] Aceptar solicitud válida y verificar historial, estado y acceso a conversación/entrega.
- [ ] Proponer punto de encuentro, fecha y hora; aceptar, rechazar o reprogramar.
- [ ] Verificar código de entrega incorrecto, código válido y que no pueda reutilizarse.
- [ ] Confirmar la entrega por ambas partes y verificar cierre coordinado de publicaciones vinculadas.
- [ ] Comprobar los estados Activos, Solicitudes, Coincidencias, Entregas y Cerrados según los datos.

## 5. Mensajes y notificaciones
- [ ] Abrir Mensajes sin seleccionar conversación: en web aparece estado vacío centrado con icono, título y descripción.
- [ ] Con una cuenta sin conversaciones, revisar el estado vacío de la lista y explorar objetos.
- [ ] Buscar conversación existente e inexistente, limpiar búsqueda y seleccionar chat.
- [ ] Enviar mensajes de A a B y de B a A; comprobar fecha, hora, estado de lectura, contador y escritura.
- [ ] Adjuntar foto privada, quitarla, enviar, responder un mensaje y cancelar respuesta.
- [ ] Probar respuestas rápidas, teclado móvil, mensajes largos, Enter/Shift+Enter y desplazamiento por historial.
- [ ] Cerrar caso y comprobar que el chat se mantiene como historial y restringe el envío.
- [ ] Comprobar avisos internos de solicitudes, coincidencias, mensajes y entregas, marcarlos como leídos y revisar contadores.
- [ ] Revisar preferencias de notificación y avisos del navegador con la aplicación abierta. Push nativo con aplicación cerrada sigue fuera del alcance de esta versión.

## 6. Perfil, privacidad y estabilidad
- [ ] Editar perfil propio, comprobar perfil público y estadísticas de recuperaciones/agradecimientos.
- [ ] Bloquear usuario, reportar publicación/usuario y comprobar acceso restringido a moderación.
- [ ] Probar que B no puede editar o borrar publicaciones de A ni leer sus conversaciones privadas.
- [ ] Simular conexión lenta o interrumpida: skeleton, mensajes de error, reintento, recuperación sin perder la navegación.
- [ ] Revisar web y Android en ambos temas: no hay texto cortado, desbordamientos, controles superpuestos ni avisos Unexpected text node.

## Validación de esta entrega
- TypeScript: correcto.
- Exportación estática web: correcta. Título FindIt y favicon verificados en HTML generado.
- Prueba interactiva con Chromium: bloqueada por las restricciones de navegación del entorno de revisión. Las verificaciones visuales, Android y Supabase real quedan pendientes.
- No hay cambios de dependencias ni migraciones en esta revisión.
