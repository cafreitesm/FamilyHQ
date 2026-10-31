# Hogar — Centro de mando familiar (FamilyHQ)

App de organización familiar implementada desde el diseño `Hogar.dc.html`. React + TypeScript + Vite, responsive.

- **≥1024px (tablet del salón):** dashboard oscuro en bento — agenda del día, tareas pendientes/completadas, equilibrio familiar de puntos, próximos eventos y avisos.
- **<1024px (móvil):** app de tema claro con barra inferior — **Hoy**, **Calendario** (mes + agenda), **Tareas** (reparto + lista ponderada) y **Perfil/Gamificación**.

En pantalla ancha aparece un selector arriba a la derecha (Tablet / Móvil / Auto) para previsualizar ambas vistas.

## Funcional (estado real, compartido)

- Completar/descompletar tareas actualiza en vivo los puntos y el **equilibrio familiar** en todas las vistas.
- Filtros de tareas (Pendientes / Completadas / Mías).
- Selección de día en el calendario con agenda por fecha.
- Crear tareas (FAB → formulario con validación) que se reflejan al instante.
- Toasts con "Deshacer" al completar.

Datos sembrados en `src/data/seed.ts` (familia: Adolfo, Karina, Antonella, Alessandro).

## Scripts

```bash
npm install
npm run dev      # servidor de desarrollo (http://localhost:5173)
npm run build    # typecheck + build de producción
npm run preview  # sirve el build
```

`design-reference.html` es el mockup estático original conservado como referencia visual.

## Backend y persistencia (Supabase + Vercel)

El estado persiste en **Supabase** (Postgres). El cliente `@supabase/supabase-js` habla directo con la API desde el front (Supabase = backend); **Vercel** sirve el SPA. Si no configuras las variables, la app funciona en local con datos de ejemplo en memoria.

### 1. Crear la base de datos
1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor**, pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql) — crea las tablas, RLS y el seed de la familia.
   - Proyecto ya existente: ejecuta solo [`supabase/shopping.sql`](supabase/shopping.sql) para añadir la lista de la compra (no borra nada).

### 2. Variables de entorno
Copia `.env.example` a `.env.local` y rellena (Supabase → Project Settings → API):

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

`npm run dev` y la app ya lee/escribe en Supabase (crear/completar tareas, eventos, perfiles y la config de Telegram se guardan al instante).

### 3. Autenticación (un solo hogar)
El RLS exige usuario autenticado, así que al abrir la app verás un **login**. Crea las cuentas del hogar en **Supabase → Authentication → Users** (o usa el enlace "Crear una" del login, que llama a `signUp`). Sin sesión no se accede a los datos. La sesión y "Cerrar sesión" están en el panel de Gestión.

> Si no configuras Supabase, no hay login: la app corre en local con datos de ejemplo.

### 4. Notificaciones por Telegram (Edge Function)
El envío real se hace desde una **Edge Function** (el bot token nunca llega al navegador). Necesitas la [CLI de Supabase](https://supabase.com/docs/guides/cli):

```bash
supabase login
supabase link --project-ref <tu-ref>
supabase functions deploy telegram-notify
```

La función lee el token/chat de la tabla `integrations` con la service-role key. En la app: **Gestión → Integraciones → Telegram**, conecta con el token de @BotFather + Chat ID y pulsa **Enviar mensaje de prueba**. Al crear tareas/eventos se envía automáticamente según los toggles de notificación.

### 5. Notificaciones del navegador
En **Gestión → Integraciones → Notificaciones del navegador**, pulsa *Activar* (pide permiso). A partir de ahí, crear tareas/eventos lanza una notificación local del navegador.

### 6. Desplegar en Vercel
1. Sube el repo a GitHub e impórtalo en [vercel.com](https://vercel.com) (detecta Vite automáticamente; `vercel.json` ya está).
2. En **Settings → Environment Variables** añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
3. Deploy.

> ⚠️ **Seguridad:** el esquema deja RLS con políticas abiertas para la clave anónima (app familiar de un solo hogar, sin login todavía). Antes de producción real, añade Supabase Auth y restringe las políticas por usuario/hogar.

## No incluido todavía

- **Multi-hogar**: hoy es un único hogar (todos los usuarios autenticados comparten los mismos datos). Para varios hogares: añadir `household_id` a las tablas y filtrar por `auth.uid()` en las políticas RLS.
- **Bot de Telegram entrante** (crear tareas escribiendo al bot): requiere una segunda Edge Function como webhook de Telegram. El envío saliente ya funciona.
