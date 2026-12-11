# Pruebas de aceptación de FindIt

Ejecutar con una base de pruebas de Supabase actualizada y dos usuarios A y B, además de un tercero C. Repetir en web y móvil. No son resultados de pruebas ejecutadas, sino pasos para verificar.

1. A publica objeto perdido, B publica objeto encontrado con datos similares. Verificar coincidencias y alertas de búsqueda, enlaces y contador de notificaciones. Proponer vínculo y aceptarlo desde la otra cuenta. C no puede leer los vínculos privados.
2. A reclama la publicación encontrada de B con evidencia privada. B solicita más información, A corrige, B acepta. Comprobar el historial, los contadores y que C no pueda acceder a las fotos privadas ni a la solicitud.
3. Abrir conversación; probar mensajes, fotos, respuestas, búsqueda, lectura, indicador de escritura y paginación. Comprobar que C no puede consultar mensajes ni canales privados. Bloquear y comprobar que no se envían nuevos mensajes; desbloquear.
4. B propone lugar, fecha y hora; A acepta. A visualiza el código y lo comparte presencialmente. B introduce el código y confirma; A confirma recepción. Verificar que una sola confirmación no cierra el caso, que un código incorrecto no confirma y que al completar se cierran las publicaciones vinculadas correspondientes. Probar cancelación y reprogramación en otro caso.
5. Verificar guardados, edición de publicaciones, 5 fotos, borrador de texto, vista previa, filtros y ordenamiento. Confirmar que la fecha/hora del hallazgo no se puede modificar.
6. Enviar información privada sobre un objeto, reportar un usuario y una publicación. Verificar perfil público sin teléfono ni correo, agradecimientos y acceso exclusivo de moderación.
7. Probar las preferencias, historial de búsquedas, modo oscuro y esqueleto de carga. Confirmar que las notificaciones web con permiso funcionan con la aplicación abierta (no son push en segundo plano).
8. Verificar errores de red, sesión expirada y navegación en tamaños pequeños. Ejecutar `npm run typecheck`, `npm run lint`, `npx expo export --platform web` y, con Supabase local, `npm run db:lint`, `npm run db:test`.
