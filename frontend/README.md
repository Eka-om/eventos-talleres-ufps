# Eventia — Frontend

Aplicación web de eventos y talleres construida con React, Vite y React Router. La autenticación usa Firebase Authentication con Google; los datos y permisos se consultan en la API Django REST Framework.

## Desarrollo local

Requiere Node.js y npm. Desde esta carpeta:

```powershell
npm install
npm run dev
```

Vite muestra la URL local en la terminal (por defecto `http://localhost:5173/`). Si aparece un mensaje de otro proceso Vite activo, vuelve a esa terminal y deténlo con `Ctrl+C` antes de iniciar otro.

Crea `frontend/.env.local` a partir de `.env.example` y configura:

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL base de la API, incluyendo `/api`, por ejemplo `https://eventos-talleres-ufps-api.onrender.com/api` |
| `VITE_FIREBASE_API_KEY` | Web API Key de la aplicación Firebase |
| `VITE_FIREBASE_AUTH_DOMAIN` | Dominio de autenticación Firebase |
| `VITE_FIREBASE_PROJECT_ID` | Identificador del proyecto Firebase |
| `VITE_FIREBASE_APP_ID` | Identificador de la aplicación web Firebase |

No subas `.env.local` ni tokens de sesión. Las variables `VITE_*` se incorporan al código enviado al navegador; la configuración web de Firebase identifica la aplicación y no reemplaza las reglas de seguridad de la API. En Firebase Authentication, habilita Google y autoriza `localhost` para desarrollo.

## Rutas principales

- `/`: panel con resumen, agenda próxima y calendario.
- `/eventos`: lista pública paginada con búsqueda y filtro por lugar.
- `/eventos/:id`: detalle público y acceso a inscritos.
- `/eventos/nuevo`: creación, requiere iniciar sesión con Google.
- `/eventos/:id/editar`: edición protegida por propiedad en frontend y API.
- `/eventos/:id/inscritos`: inscritos y marcado de asistencia en inscripciones propias.
- `/login`: inicio de sesión y retorno a la ruta solicitada.


## Calidad y compilación

```powershell
npm run lint
npm run build
```

El resultado de producción queda en `dist/`. `vercel.json` reescribe rutas del cliente a `index.html`, necesario para abrir o recargar rutas profundas de React Router.

## Despliegue en Vercel

Este proyecto se despliega manualmente desde `frontend/` con Vercel CLI. Desde la raíz del repositorio, actualiza `main` y luego entra a `frontend/`:

```powershell
git pull origin main
cd frontend
vercel login
vercel link
```

Al crear el proyecto, selecciona tu cuenta y usa la configuración detectada de Vite (`npm run build`, salida `dist`). Configura estas cinco variables en Vercel → Settings → Environment Variables para Production:

- `VITE_API_URL=https://eventos-talleres-ufps-api.onrender.com/api`
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_APP_ID`

Despliega con:

```powershell
vercel --prod
```

Como el repositorio es de otra cuenta personal de GitHub, el proyecto no está conectado a Git para despliegues automáticos. Después de cada merge en `main`, actualiza la rama y ejecuta `vercel --prod` desde `frontend/`.

Para el dominio de producción actual (`https://eventia-ufps.vercel.app`):

1. Agrega `eventia-ufps.vercel.app` en Firebase Authentication → Settings → Authorized domains (solo el hostname, sin `https://`).
2. Añade `https://eventia-ufps.vercel.app` a `CORS_ALLOWED_ORIGINS` del backend en Render, conservando los demás orígenes, y vuelve a desplegar la API.
3. Comprueba inicio de sesión, lista, detalle y recarga directa de `/eventos` y `/eventos/:id`.

La URL pública está en el README raíz.
