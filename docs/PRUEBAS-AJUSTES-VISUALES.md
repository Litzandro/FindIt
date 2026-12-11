# Pruebas de regresión: index, filtros y notificaciones

## Index público
- [ ] Comparar con el diseño anterior: conservar encabezado, textos, botones y sección Cómo funciona en web.
- [ ] Abrir en anchos de 320, 360, 390, 457, 768, 850 y 1440 px: las tarjetas no se superponen al título ni a los botones.
- [ ] Verificar el inicio nativo de Android: título, acciones y tarjetas fluyen verticalmente.
- [ ] Cambiar tema en index, cuenta y pantallas privadas; el selector debe ser uniforme.
- [ ] Abrir una publicación como visitante: modal sin cambio de URL; cerrar y volver a la misma posición.
- [ ] Entrar y salir del catálogo público. Abrir registro y acceso; no debe aparecer el error Slot.

## Filtros y catálogo
- [ ] Comprobar que el catálogo de escritorio utiliza el espacio disponible y no muestra filtros fijos a la izquierda.
- [ ] Abrir Filtros: panel derecho en escritorio; panel inferior en móvil/web compacta. El catálogo no cambia su distribución.
- [ ] Desplazarse por el interior del panel y verificar que se puede acceder a todas las opciones, incluidos los campos de fechas.
- [ ] Seleccionar tipo, lugar, categoría, fechas y orden. Verificar el contador del botón y el número de resultados.
- [ ] Cerrar con X, fondo, Escape en web o Atrás en Android. Los filtros se conservan al volver a abrir el panel.
- [ ] Usar Ver resultados; revisar las publicaciones correspondientes.
- [ ] Limpiar filtros; comprobar que criterios, búsqueda y contador vuelven al estado inicial.
- [ ] Comprobar búsquedas recientes, historial y estado sin resultados.
- [ ] Repetir en modo oscuro y con teclado móvil visible en campos de fecha.

## Notificaciones
- [ ] Confirmar que solo Todas y Sin leer aparecen en la fila de pestañas.
- [ ] Verificar que la acción Marcar todo como leído (Leer todo en móvil) aparece junto al título, no en la lista de pestañas.
- [ ] Generar notificaciones con dos cuentas, usar la acción y comprobar que la campana y los contadores se actualizan.
- [ ] Verificar que Sin leer queda vacío y que la acción queda deshabilitada cuando no hay pendientes.
- [ ] Confirmar que abrir una notificación individual sigue navegando a la pantalla correspondiente.

## Regresión
- [ ] Probar una ruta privada en incógnito: redirección al index.
- [ ] Ejecutar npm ci, npm run typecheck y npx expo start --clear.
- [ ] Revisar el checklist general en PRUEBAS-GENERALES.md.
