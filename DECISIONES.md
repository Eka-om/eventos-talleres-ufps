# Decisiones

## Seguridad en la autenticación (Juan Diego)

- **El login lo hace Google.** La API no tiene login propio ni guarda contraseñas. Así no cuidamos contraseñas de nadie, y si alguien se roba la base de datos no encuentra claves.
- **No le creemos al frontend.** La página manda el token de Google en cada petición y la API le pregunta a Google si es real antes de hacer cualquier cosa. Si solo recibiéramos un correo, cualquiera con Postman podría hacerse pasar por otro. Sin token, o con un token vencido o alterado, la respuesta es 401.
- **Sin token propio.** En clase vimos SimpleJWT con un endpoint de login, pero la actividad pide que la API no tenga login. Por eso usamos directamente el token de Firebase, que además vence solo en una hora.
- **A cada persona la reconocemos por su identificador de Google, no por su correo.** Las cuentas que entran con Google quedan sin contraseña en Django, así que no sirven para entrar al admin. El admin tiene su propio usuario y contraseña.
- **Quién creó cada registro lo dice el token, no el usuario.** Si alguien manda `creado_por` en la petición, se ignora. Solo quien creó un registro puede editarlo, borrarlo o marcar asistencia; los demás reciben 403.
- **Solo nuestras páginas pueden llamar a la API desde el navegador** (CORS), y no usamos cookies.

## Qué es secreto y dónde quedó (Juan Diego)

| Valor | ¿Es secreto? | Dónde está |
|---|---|---|
| `SECRET_KEY` de Django | Sí | Variable en Render (la generó Render) |
| Usuario y contraseña del admin | Sí | Variables en Render y fuera del repo |
| URL de la base de datos (lleva usuario y clave) | Sí | Variable en Render |
| Tokens de Google para probar | Sí, aunque duran una hora | Solo en Bruno, como secretos de cada equipo |
| API key web de Firebase | No del todo: va dentro de la página para que el navegador pueda iniciar sesión. Lo que protege la API es que Google revise el token | Variable en Render y en Vercel |
| `authDomain`, `projectId`, `appId` de Firebase | No | Variables en Vercel |

Los archivos `.env` no se suben (están en `.gitignore`) y cada lado tiene un `.env.example` solo con los nombres. Revisamos el historial de commits y no hay llaves.

## Qué le corregimos al agente

**Juan Diego**
- Comparé lo que proponía con las diapositivas y con la actividad: las diapositivas usan SimpleJWT, pero la actividad no permite un login propio, así que quedó el token de Firebase en cada petición.
- La petición de Bruno del "token alterado" en realidad mandaba el token bueno y respondía 201. Lo vi al probar y se corrigió para que de verdad altere el token y responda 401.
- El agente dijo primero que el error de Erika también dañaba el mensaje de inscripción duplicada. Al probarlo no era así; el único problema real era que `asistio` se podía cambiar desde el cliente.

**Erika**
- Corregí la ubicación de read_only_fields en InscripcionSerializer. La línea había quedado fuera de class Meta y Django REST Framework no la aplicaba. Después de moverla, comprobé que asistio quedó como campo de solo lectura en el serializador.

**Joseph**
- Para mostrar una lista completa sin descargar todos los eventos al navegador, conecté `/eventos` con la paginación de la API y envié búsqueda y lugar como parámetros del servidor. Conservé el panel como resumen de agenda.
- La edición y las acciones de gestión se presentan solo a quien coincide con `creado_por` de `/api/yo/`; la API sigue siendo quien aplica el permiso definitivo. Protegí las rutas privadas y conservo la ruta solicitada para volver después del login.
- El endpoint `GET /eventos/{id}/inscritos/` solo devuelve asistentes, sin el identificador ni el estado de la inscripción. Para marcar asistencia, cruzo esa lista con `GET /inscripciones/?evento=...` y envío el `id` de la inscripción a `POST /inscripciones/{id}/marcar-asistencia/`. El botón aparece únicamente para una inscripción creada por la persona autenticada.
- Moví `read_only_fields = ("fecha_inscripcion", "asistio")` dentro de `InscripcionSerializer.Meta` para impedir que el cliente altere la asistencia con un `POST` o `PATCH`. También manejo el caso de eliminación de eventos con inscripciones protegidas como un error de validación legible, en lugar de dejar que termine en un error 500.
- Documenté el setup del frontend y la configuración de Vercel; añadí la reescritura SPA para que React Router soporte recarga directa en rutas internas. La URL pública sigue pendiente hasta realizar el despliegue y configurar CORS y dominios autorizados de Firebase.
