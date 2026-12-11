# Pruebas de detalle y coordinación de entrega

## Preparación

- [ ] Hacer una copia de seguridad y aplicar la migración `20261210000100_refine_recovery.sql`.
- [ ] Ejecutar `npm ci` en frontend y `npx expo start --clear`.
- [ ] Usar dos cuentas en ventanas independientes; repetir los escenarios en móvil y en ambos temas.

## Detalle

- [ ] Autor de un hallazgo: ver número de solicitudes, abrir solo las relacionadas con el objeto.
- [ ] Autor de una pérdida: buscar coincidencias; abrir las publicaciones relacionadas y las pistas recibidas.
- [ ] Visitante autenticado: reclamar un hallazgo o publicar un hallazgo relacionado con una pérdida.
- [ ] Comprobar que el detalle no muestra un segundo botón de reclamar si ya existe una solicitud.
- [ ] Abrir Más opciones: perfil, compartir, guardar, reportar y bloquear; comprobar que no se muestran acciones contra uno mismo.
- [ ] Verificar confirmación antes de bloquear, archivar o marcar como recuperado por cuenta propia.
- [ ] Proponer/aceptar/rechazar un vínculo; comprobar que el vínculo no se confunde con la entrega.
- [ ] Comprobar que las opciones secundarias cerradas no ocupan el espacio de las acciones principales.

## Solicitudes

- [ ] Enviar prueba de propiedad con foto; solicitar evidencia adicional y actualizarla.
- [ ] Aceptar una solicitud; desde una tercera cuenta comprobar que no se puede aceptar otra para el mismo hallazgo.
- [ ] Abrir Coordinar entrega desde detalle, Mis casos y chat.
- [ ] Cancelar una recuperación aceptada como autor, indicando un motivo (antes de una confirmación).
- [ ] Comprobar historial y notificación de cancelación.
- [ ] Probar cierre manual: bloqueado con recuperación aceptada, permitido si no hay entrega pendiente.

## Entrega

- [ ] Elegir el lugar de la lista e indicar el punto público específico.
- [ ] Abrir calendario, recorrer meses y comprobar que los días pasados están deshabilitados.
- [ ] Elegir hora y minutos; comprobar que la fecha/hora pasadas no permiten enviar.
- [ ] Enviar propuesta y comprobar notificación y estado Pendiente de aceptación en las dos cuentas.
- [ ] Editar propuesta y comprobar que se precargan sus datos; descartar cambios y verificar que no cambia el encuentro guardado.
- [ ] Aceptar como contraparte (no como proponente).
- [ ] Proponer otro encuentro y comprobar que se necesita aceptar otra vez.
- [ ] Cancelar solo el encuentro; la solicitud debe seguir aceptada y permitir otra propuesta.
- [ ] Ver código como receptor y probar código incorrecto como quien entrega.
- [ ] Confirmar una parte y comprobar que la otra sigue pendiente y que ya no se puede cancelar ni reprogramar.
- [ ] Confirmar ambas partes; comprobar que el hallazgo y la pérdida vinculada, si existe y pertenece al solicitante, quedan recuperados.
- [ ] Verificar que la entrega completada queda disponible en Mis casos → Entregas y no ofrece acciones de modificación.

Las comprobaciones funcionales dependen de una instancia real de Supabase. El código conserva la confirmación manual como alternativa al código de entrega. No se introducen dependencias npm nuevas.
