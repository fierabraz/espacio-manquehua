# Espacio Manquehua

Web del espacio: cursos, horario semanal, inscripciones y arriendo de salas por bloque, con un panel de administración.

- `index.html`: la web pública.
- `admin.html`: el panel (con correo y contraseña).
- `js/config.js`: datos de conexión a Supabase.
- `supabase/schema.sql`: tablas y permisos de la base de datos.

Sin Supabase configurado, la web funciona igual con el contenido de ejemplo y las solicitudes se envían por WhatsApp.

## Puesta en marcha

1. **Supabase.** Crea un proyecto en supabase.com. En *SQL Editor* pega `supabase/schema.sql`, cambia el correo de la última línea por el tuyo y ejecútalo.
2. **Usuario administrador.** En *Authentication → Users → Add user* crea tu usuario con ese mismo correo y una contraseña. En *Authentication → Providers → Email* (o *Sign In / Up*) desactiva "Allow new users to sign up".
3. **Conexión.** En *Project Settings → API* copia la *Project URL* y la clave *anon public* en `js/config.js`. Nunca uses la clave `service_role` aquí.
4. **GitHub Pages.** En el repositorio: *Settings → Pages → Deploy from a branch → main / (root)*. La web queda en `https://<usuario>.github.io/espacio-manquehua/` y el panel en `.../admin.html`.
5. Entra al panel, revisa el contenido y aprieta **Guardar y publicar** una vez para guardarlo en la base de datos.

## Cómo funciona

- El contenido (cursos, salas, bloques, días cerrados, bloques ocupados a mano) se guarda en la tabla `contenido`.
- Las inscripciones y reservas quedan en `inscripciones` y `reservas` con estado *pendiente*. Desde el panel se confirman o cancelan.
- Una reserva pendiente o confirmada aparta el bloque; si se cancela, el bloque vuelve a quedar libre.
- La web pública solo ve qué bloques están tomados y cuántos inscritos hay por curso, nunca los datos personales.
