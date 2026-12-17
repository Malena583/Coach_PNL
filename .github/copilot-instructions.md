# Coach en PNL: reglas del proyecto

## Producto
Plataforma web responsive (PC y móvil) con vista pública/cliente y dashboard admin.
No hay contenido estático: todo lo carga el admin y se lee desde la API.
Pestañas: Técnicas, Música, Maquetas, Juegos, Biblioteca, Cursos, Al servicio, Agenda, Consultorio.
Interfaz y mensajes en español.

## Stack
- Monorepo con npm workspaces: `client/` y `server/`
- client: React + Vite, **JavaScript**, React Router, Axios, Yup, Lucide React, Tailwind CSS
- server: Node + Express, **TypeScript estricto**, TypeORM, PostgreSQL, Yup, JWT
- Despliegue previsto: Vercel (client), Render (server), Neon (PostgreSQL), almacenamiento externo para archivos

## Arquitectura del server
`src/{config,database,common,modules}`. Cada módulo: `entity`, `schema`, `service`, `controller`, `routes`.
- routes -> middlewares -> controller -> service -> repository
- El controller no tiene lógica de negocio.
- CRUD común en una fábrica/clase base reutilizable; los módulos solo declaran lo propio.
- Middlewares: `authenticate`, `authorize(permission)`, `validate(schema)`, `errorHandler`, rate limit en auth.
- Respuesta: `{ data, meta }`; error: `{ error: { code, message, details } }`.
- Cambios de base solo con migraciones (`synchronize: false`).

## Arquitectura del client
`src/{api,app,components/ui,components/crud,features,layouts,hooks,context,styles}`
- Una sola instancia de Axios con interceptores.
- CRUD genérico (tabla/tarjetas, formulario por configuración, modal, confirmación).
- Colores como tokens; nunca hexadecimales sueltos en componentes.
- Mobile first. Estados de carga, vacío y error en toda vista.

## Roles y permisos
- Visitante: lee contenido publicado.
- CLIENT: además reserva turnos, envía consultas, se inscribe a cursos y ve solo lo suyo.
- ADMIN: gestiona todo.
- Permisos `recurso:accion` (ej. `technique:create`, `appointment:read_own`) en un único mapa rol -> permisos.
- El server siempre valida permisos y propiedad del recurso. Ocultar botones no es seguridad.
- El registro público solo crea CLIENT. El ADMIN inicial se crea con un seed desde variables de entorno.

## Modelo base
Todo contenido: `id (uuid)`, `slug`, `status (DRAFT|PUBLISHED)`, `order`, `createdAt`, `updatedAt`, `deletedAt`.

## Almacenamiento de archivos
- La base de datos guarda solo texto y URLs, nunca archivos ni base64.
- Los archivos propios se suben a Cloudinary; en la base de datos se guardan la URL y el `publicId`.

## Seguridad
- Contraseñas con argon2 o bcrypt.
- Access token corto y refresh token rotativo en cookie httpOnly.
- Secretos solo en `.env` (mantener `.env.example`).
- Las consultas de clientes son privadas; pedir consentimiento de privacidad.

## Forma de trabajo
- Antes de crear algo, revisa si ya existe y reutilízalo.
- No agregues librerías ni funciones que no se pidieron.
- Al terminar, lista archivos creados o modificados y cómo probarlo.

Pendiente antes del deploy: exportación y supresión de cuenta completa (Consultorio + progreso de juegos).