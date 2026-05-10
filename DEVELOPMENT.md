# Job Tracker — Development Guide

## Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Frontend | Next.js 16 (App Router) | Solo UI y rutas — consume la API de Express |
| Backend | Express + TypeScript | REST API independiente, reutilizable por cualquier cliente |
| Lenguaje | TypeScript | Tipado estático, detección de errores en desarrollo, mejor DX |
| Estilos | Tailwind CSS v4 | Utility-first, rápido, sin CSS files separados |
| Estado global | Zustand | Más simple que Redux, no necesita Provider, ideal para proyectos medianos |
| Validación | Zod | Schemas reutilizables entre frontend y API, integra con TypeScript |
| ORM | Prisma | Queries type-safe, migraciones en código, autocompletado total, muy demandado en el mercado |
| Auth + DB | Supabase | PostgreSQL managed, auth integrada, JWT para verificar sesión en Express |
| Componentes | Storybook | Desarrollar y documentar UI components en aislamiento |
| Deploy | Vercel | Integración nativa con Next.js, previews automáticos por PR |

---

## Arquitectura

```
Browser
  │
  ├── apps/web (Next.js)
  │     ├── Server Components  →  fetch a Express API
  │     ├── Client Components  →  interactividad, formularios, Zustand store
  │     └── middleware.ts      →  verifica sesión antes de cada request a /dashboard/*
  │
  ├── apps/api (Express)
  │     ├── routes/            →  GET/POST/PATCH/DELETE /applications
  │     ├── middleware/        →  auth, validación Zod, error handling
  │     └── lib/supabase       →  cliente servidor de Supabase
  │
  └── Supabase
        ├── Auth               →  manejo de sesión con JWT
        └── PostgreSQL + RLS   →  cada usuario solo accede a sus propios datos
```

### Por qué esta arquitectura

- **Backend Express separado.** API REST independiente, consumible desde cualquier cliente (web, mobile, CLI). Habilidad muy demandada en el mercado laboral.
- **Prisma como ORM.** Queries type-safe contra el PostgreSQL de Supabase. Bypassa RLS — la seguridad recae en el middleware JWT de Express que filtra por `user_id`.
- **Tipos compartidos en packages/types.** El frontend y el backend comparten los mismos tipos TypeScript — sin duplicación.
- **Supabase solo para auth.** JWT generado por Supabase Auth, verificado en Express middleware. La DB se accede via Prisma directamente.
- **Zustand en cliente.** Las postulaciones se cargan una vez y se guardan en el store. Al navegar entre páginas no hay re-fetches innecesarios.

---

## Base de datos

### Diagrama

```
auth.users (Supabase)
    │
    └── applications
          ├── interviews  (cascade delete)
          └── contacts    (cascade delete)
```

### Tablas

**applications** — postulación principal
```
id              uuid PK
user_id         uuid → auth.users
company         text NOT NULL
position        text NOT NULL
status          applied | interviewing | offer | rejected
url             text
salary          integer
notes           text
created_at      timestamptz
```

**interviews** — rondas de entrevista por postulación
```
id              uuid PK
application_id  uuid → applications (cascade)
type            phone | technical | hr | final
scheduled_at    timestamptz
notes           text
created_at      timestamptz
```

**contacts** — personas de contacto por postulación
```
id              uuid PK
application_id  uuid → applications (cascade)
name            text NOT NULL
role            text
email           text
linkedin        text
created_at      timestamptz
```

### Decisiones de diseño

- **UUID sobre INT.** Más seguro (no predecible en URLs), estándar en Supabase.
- **cascade delete.** Si se borra una postulación, entrevistas y contactos se eliminan solos — sin huérfanos.
- **status como text con CHECK.** Simple de consultar, fácil de extender. Alternativa sería una tabla `statuses` pero es overkill aquí.
- **RLS activado en las 3 tablas.** Seguridad a nivel de base de datos, no solo de aplicación.

---

## Estructura de carpetas

```
job-tracker/                      ← monorepo raíz (pnpm workspaces)
├── apps/
│   ├── web/                      ← Next.js (solo frontend)
│   │   └── src/
│   │       ├── app/
│   │       │   ├── (auth)/       ← rutas públicas, layout sin sidebar
│   │       │   │   ├── login/page.tsx
│   │       │   │   └── register/page.tsx
│   │       │   ├── (dashboard)/  ← rutas protegidas, layout con sidebar
│   │       │   │   ├── layout.tsx
│   │       │   │   ├── dashboard/page.tsx
│   │       │   │   └── applications/
│   │       │   │       ├── page.tsx
│   │       │   │       └── [id]/page.tsx
│   │       │   ├── layout.tsx
│   │       │   └── page.tsx      ← landing pública
│   │       ├── components/
│   │       │   ├── ui/           ← Button, Badge, Input, Card, Modal
│   │       │   └── layout/       ← Navbar, Sidebar
│   │       ├── lib/
│   │       │   ├── supabase/
│   │       │   │   └── client.ts ← createBrowserClient
│   │       │   └── store/
│   │       │       └── applications.ts ← store Zustand
│   │       └── middleware.ts     ← protege /dashboard/*
│   │
│   └── api/                      ← Express (backend REST)
│       └── src/
│           ├── routes/           ← GET/POST/PATCH/DELETE /applications
│           ├── middleware/       ← auth JWT, validación Zod, error handling
│           └── lib/
│               ├── prisma.ts     ← cliente Prisma
│               └── supabase.ts   ← cliente Supabase (solo auth/JWT)
│
└── packages/
    └── types/                    ← tipos TypeScript compartidos
        └── src/
            └── index.ts          ← Application, Interview, Contact
```

---

## Roadmap de desarrollo

### Fase 1 — Fundación (monorepo + tipos)
- [x] Configurar pnpm workspaces
- [x] Crear `packages/types/src/index.ts` — tipos compartidos (Application, Interview, Contact)
- [x] Configurar variables de entorno `apps/api/.env` y `apps/web/.env.local`

### Fase 2 — Base de datos (Prisma + Supabase)
- [x] Escribir `apps/api/prisma/schema.prisma` — modelos Application, Interview, Contact
- [x] Correr `prisma migrate dev` — crear tablas en Supabase
- [x] Crear `apps/api/src/lib/prisma.ts` — cliente Prisma singleton

### Fase 3 — Backend Express
- [ ] Crear `apps/api/src/index.ts` — servidor Express con cors y dotenv
- [ ] Crear `apps/api/src/lib/supabase.ts` — cliente Supabase (solo para verificar JWT)
- [ ] Crear `apps/api/src/middleware/auth.ts` — verifica JWT de Supabase en cada request
- [ ] Crear `apps/api/src/routes/applications.ts` — CRUD completo
  - [ ] `GET /applications` — listar postulaciones del usuario
  - [ ] `POST /applications` — crear postulación (validar con Zod)
  - [ ] `PATCH /applications/:id` — editar postulación
  - [ ] `DELETE /applications/:id` — eliminar postulación

### Fase 4 — Auth (frontend)
- [ ] Crear `apps/web/src/lib/supabase/client.ts` — cliente browser
- [ ] Crear `apps/web/src/middleware.ts` — protege rutas `/dashboard/*`
- [ ] Página `/register` — formulario con Zod + Supabase Auth
- [ ] Página `/login` — formulario con Zod + Supabase Auth

### Fase 5 — Store y estado (frontend)
- [ ] Crear `apps/web/src/lib/store/applications.ts` — store Zustand
- [ ] Actions: fetch (llama a Express), add, update, remove

### Fase 6 — Frontend
- [ ] Componentes base: Button, Badge, Input, Card
- [ ] Layout del dashboard (sidebar + navbar)
- [ ] Página `/dashboard` — stats (totales por estado, próximas entrevistas)
- [ ] Página `/applications` — lista con filtros por status
- [ ] Página `/applications/[id]` — detalle: editar, entrevistas y contactos

### Fase 7 — CI/CD & Deploy
- [ ] Crear `.github/workflows/ci.yml` — TypeScript check en cada push
- [ ] Deploy `apps/web` en Vercel (CD automático desde GitHub)
- [ ] Deploy `apps/api` en Render (CD automático desde GitHub)
- [ ] Configurar variables de entorno en ambas plataformas
- [ ] Smoke test en producción

### Fase 8 — Docker
- [ ] `Dockerfile` para `apps/api`
- [ ] `Dockerfile` para `apps/web`
- [ ] `docker-compose.yml` en la raíz para correr todo junto en local
- [ ] Documentar cómo levantar el proyecto con Docker

---

## Convenciones del proyecto

- Componentes de servidor por defecto — agregar `"use client"` solo cuando sea necesario
- Validar con Zod en el formulario (cliente) y en Express (servidor)
- Nombres de archivos en `kebab-case`, componentes en `PascalCase`
- Un componente por archivo
