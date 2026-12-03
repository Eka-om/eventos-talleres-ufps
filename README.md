# Eventos y talleres UFPS

Aplicación para publicar eventos y talleres de la facultad con cupo limitado. Cualquiera puede consultar los eventos; para crear o editar eventos y marcar asistencia hay que entrar con una cuenta de Google.

Grupo 9 de Programación Web (UFPS): Erika, Juan Diego Rojas y Joseph.

## URLs públicas

- API: https://eventos-talleres-ufps-api.onrender.com/api/
- Documentación (Swagger): https://eventos-talleres-ufps-api.onrender.com/api/docs/
- Frontend: https://eventia-ufps.vercel.app

El plan gratis de Render se duerme: la primera petición del día puede tardar cerca de un minuto.

## Levantar el backend en tu equipo

Requiere Python 3.13 o superior. En PowerShell, desde `backend/`:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
$env:FIREBASE_API_KEY = "<Web API Key de Firebase>"
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py runserver
```

La API queda en http://127.0.0.1:8000/api/. Sin `FIREBASE_API_KEY` se puede leer, pero toda petición con token responde 503. Las variables están en `backend/.env.example`:

| Variable | Para qué |
|---|---|
| `SECRET_KEY` | Clave de Django (obligatoria en producción) |
| `DEBUG` | `True` en tu equipo, `False` en Render |
| `DATABASE_URL` | Postgres en Render; sin ella usa SQLite |
| `FIREBASE_API_KEY` | Web API Key de Firebase, para verificar los tokens con Google |
| `CORS_ALLOWED_ORIGINS` | Páginas que pueden llamar a la API, separadas por coma (en desarrollo ya permite `http://localhost:5173`) |
| `DJANGO_SUPERUSER_*` | Usuario del admin que se crea al desplegar |

Pruebas automáticas de autenticación y permisos: `.venv\Scripts\python manage.py test eventos`

Para conseguir un token de Google sin el frontend: `.venv\Scripts\python -m http.server 5173 --directory herramientas` y abrir http://localhost:5173/obtener-token.html.

## Levantar el frontend en tu equipo

Requiere Node.js y npm. Desde `frontend/`:

```powershell
npm install
npm run dev
```

Crea `frontend/.env.local` con las variables de `frontend/.env.example`:

| Variable | Para qué |
|---|---|
| `VITE_API_URL` | URL base de la API, incluyendo `/api` |
| `VITE_FIREBASE_API_KEY` | Web API Key de Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación de Firebase |
| `VITE_FIREBASE_PROJECT_ID` | Identificador del proyecto Firebase |
| `VITE_FIREBASE_APP_ID` | Identificador de la aplicación web Firebase |

Habilita Google en Firebase Authentication y autoriza `localhost`. No subas `.env.local` ni tokens de sesión. Consulta [frontend/README.md](frontend/README.md) para rutas y pasos de despliegue.

## Cómo usa la API el frontend

- **Login:** el frontend inicia sesión con Google (Firebase) y obtiene el ID Token con `user.getIdToken()`. La API no tiene endpoint de login.
- **Header:** en cada petición que necesite sesión: `Authorization: Bearer <ID Token>`. Leer (GET) no necesita token.
- **`GET /api/yo/`:** devuelve `{"id", "nombre", "correo"}` de quien hace la petición.
- **`creado_por` y `creado_por_nombre`:** vienen en cada evento, asistente e inscripción. Para mostrar editar, borrar o marcar asistencia solo en lo propio, compara `creado_por` con el `id` de `/api/yo/`. No se envían al crear: los pone la API.
- **Errores:** siempre llegan como JSON.
  - `401`: falta el token o no sirve. Viene `{"detail": "..."}`; hay que volver a iniciar sesión o renovar el token.
  - `403`: el registro es de otra persona. Viene `{"detail": "Solo quien creó este registro puede modificarlo."}`.
  - `400`: validación. Viene un objeto con un mensaje por campo, por ejemplo `{"cupo": ["El cupo debe ser al menos 1."]}`.
- **Listas:** paginadas de a 10, con `count`, `next`, `previous` y `results`.

## Despliegue

- **Backend (Render):** servicio web con Root Directory `backend`, Build Command `bash build.sh`, Start Command `python -m gunicorn config.wsgi:application`, base Postgres gratis y las variables de la tabla de arriba con `DEBUG=False`. El repositorio también trae `render.yaml` por si se despliega como Blueprint.
- **Frontend (Vercel):** https://eventia-ufps.vercel.app. Aplicación React/Vite con Root Directory `frontend`, build `npm run build` y salida `dist`. Se despliega manualmente desde `frontend/` con Vercel CLI (`vercel --prod`); tras cada merge en `main`, actualiza la copia local y vuelve a desplegar. Configura en Vercel las cinco variables `VITE_*`. El dominio está autorizado en Firebase Authentication y agregado a `CORS_ALLOWED_ORIGINS` en Render.

## Colección y evidencias

- `colecciones/bruno/`: abrir la carpeta en Bruno y elegir el entorno `Render` o `Local`. Los tokens `tokenA` y `tokenB` van en la pestaña Secrets del entorno y no se guardan en el repositorio.
- `evidencias/`: capturas tomadas contra la URL de Render.

## Notas sobre el historial

- **PR #2 integrado por quien lo abrió.** La regla del grupo es que otra persona revise y una cada PR. En el PR #2 (`auth-firebase`, que llevó a `main` el backend de Erika y la autenticación de Juan Diego) hubo una excepción: Erika no estaba disponible y el backend tenía que quedar en `main` para que Joseph pudiera avanzar con el frontend, así que Juan Diego lo integró desde su propia cuenta. Se usó un merge commit para que cada commit conserve a su autor.
- **Claude aparece entre los contribuidores.** El commit `571c257` (*Agregar capturas de seguridad contra la API en Render*) lo hizo Claude Code, el agente de IA que usó Juan Diego, desde su equipo y su cuenta de git. El mensaje del commit incluye la línea `Co-Authored-By: Claude`, y por eso GitHub lo muestra como contribuidor. Las tres capturas de ese commit las tomó Juan Diego en Bruno contra la API en Render; el agente solo les puso los nombres y las subió a `evidencias/`.
