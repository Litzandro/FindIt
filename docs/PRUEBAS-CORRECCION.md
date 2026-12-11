# Pruebas de regresión: inicio y rutas web

- [ ] Ejecutar `npm ci` desde frontend en una carpeta recién extraída.
- [ ] Ejecutar `npm run typecheck`.
- [ ] Abrir el index con `npx expo start --clear` y pulsar `w`.
- [ ] Abrir registro e inicio de sesión desde todos los botones del index en modo claro y oscuro; no debe aparecer el error Slot.
- [ ] Abrir un objeto desde el index: aparece el modal y la URL permanece en `/`.
- [ ] Abrir en incógnito las siguientes rutas privadas: todas deben terminar en `/` sin montar la pantalla privada.

- [ ] `/mensajes`
- [ ] `/chat`
- [ ] `/mis-casos`
- [ ] `/notificaciones`
- [ ] `/publicar`
- [ ] `/configuracion`
- [ ] `/mi-perfil`
- [ ] `/editar-perfil`
- [ ] `/detalle?id=ID_REAL`
- [ ] `/reclamar?id=ID_REAL`
- [ ] `/entrega?id=ID_REAL`
- [ ] `/guardados`
- [ ] `/perfil-publico?id=ID_REAL`
- [ ] `/moderacion`
- [ ] `/ayuda`
- [ ] `/conexion`
- [ ] `/vista-previa?id=ID_REAL`

- [ ] Recargar una ruta privada con sesión válida: conserva el acceso tras el skeleton.
- [ ] Cerrar sesión y utilizar Atrás: no se muestra contenido privado.
- [ ] Iniciar sesión desde la vista previa flotante: se abre el detalle del objeto.
- [ ] Verificar el enlace de confirmación y recuperación (`/auth-callback`).
- [ ] Repetir la navegación de inicio y cuenta en Android.

La protección web es de navegación; las políticas RLS de Supabase siguen siendo la capa de autorización de datos.

## Validaciones en el entorno de revisión

- `npm ci --dry-run --offline --ignore-scripts --no-audit --no-fund`: correcto con npm 10.9.2, incluido el lockfile actualizado.
- `npm run typecheck`: correcto con las dependencias disponibles.
- Exportación web estática: correcta (22 rutas, sin sitemap de Expo).
- Pendiente: instalación real desde npm, ESLint y pruebas interactivas con Supabase en un navegador o dispositivo.
