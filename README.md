# Bill Bee

Bill Bee is a full-stack Next.js application for creating and tracking quotes,
invoices, expenses, and related business records.

## Project structure

Application code lives in `src/`:

```text
src/
├── app/          # Next.js routes, layouts, and thin HTTP handlers
├── components/   # Shared, domain-neutral UI and visual effects
├── features/     # Business capabilities and their UI/server logic
├── i18n/         # Locale provider, switcher, and translation catalogs
├── lib/          # Environment-neutral application utilities
└── server/       # Database, email, HTTP, security, and domain infrastructure

tests/
├── unit/         # Fast unit and service tests mirroring src/
└── e2e/          # Browser and real-HTTP application tests
```

Keep `src/app` focused on Next.js conventions. Feature-specific code belongs in
`src/features/<feature>`, reusable primitives in `src/components`, and server
infrastructure in `src/server`. See [the architecture guide](docs/architecture.md)
for placement and dependency rules.

## Getting Started

First, run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Route entrypoints are under `src/app`. The page auto-updates as you edit files.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Verification

```bash
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

## Learn More

- [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [Next.js testing guide](https://nextjs.org/docs/app/guides/testing)
- [Next.js backend-for-frontend guide](https://nextjs.org/docs/app/guides/backend-for-frontend)
