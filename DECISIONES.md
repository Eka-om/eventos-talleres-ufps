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
- Simplifiqué el panel porque el menú lateral repetía opciones que ya estaban disponibles en la pantalla principal.
- Ajusté la lista pública para que búsqueda, filtro por lugar y paginación consulten la API. También conecté la edición y la gestión de inscritos con los permisos existentes.
- Cuando un evento no existe, la API devolvía un error técnico en inglés. Ajusté la vista para mostrar un mensaje claro en español.