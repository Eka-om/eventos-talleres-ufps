# Proyecto
Eventos y talleres UFPS (Programación Web, grupo 9, variante C). La facultad publica eventos con cupo y los estudiantes se inscriben.
- `backend/`: API en Django + Django REST Framework (app `eventos`). Se despliega en Render con `rootDir: backend`.
- `frontend/`: React + Vite + React Router. Se despliega en Vercel con Root Directory `frontend`.
- `colecciones/bruno/`: colección de Bruno. `evidencias/`: capturas.

# Comandos
Backend (desde `backend/`):
- `python -m venv .venv` y `.venv\Scripts\python -m pip install -r requirements.txt`
- `python manage.py migrate` · `python manage.py runserver`
- Pruebas: `python manage.py test eventos`
Frontend (desde `frontend/`): `npm install` · `npm run dev`

# Convenciones
- Mensajes de la API en español.
- Serializadores con `fields` explícitos, nunca `"__all__"`.
- Sin librerías nuevas sin preguntar al grupo.
- Una rama por tarea saliendo de `main`; nadie mezcla su propio PR.

# Seguridad
- El login es solo con Google (Firebase). La API no tiene endpoint de login ni recibe contraseñas.
- Toda petición con sesión manda `Authorization: Bearer <ID Token de Firebase>`. La API verifica el token con Google antes de hacer cualquier otra cosa: sin token o con token inválido responde 401.
- Nunca confiar en datos de identidad que mande el cliente (correo, nombre, `creado_por`). El usuario sale del token verificado.
- `creado_por` se asigna en el servidor. Solo el creador edita, borra o ejecuta la acción POST (otro usuario: 403). Leer es público.
- Los usuarios de Google se identifican por su uid y no tienen contraseña en Django. El admin usa su propio usuario y contraseña.
- Configuración y secretos en variables de entorno (Render y Vercel). Nunca escribir llaves, tokens, contraseñas ni el contenido de un `.env` en el código, en este archivo, en la colección de Bruno ni en un commit.
- No desactivar ni saltarse la autenticación o los permisos para "hacer que funcione".
- Antes de cada commit leer el `git diff` completo.
