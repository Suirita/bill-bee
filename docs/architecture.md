# Application architecture

Next.js intentionally supports several project-organization strategies. Bill Bee
uses a hybrid structure: a thin App Router layer, feature-owned business code,
shared UI primitives, and isolated server infrastructure.

## Placement rules

- `src/app` owns URLs and Next.js special files (`page`, `layout`, `route`,
  `loading`, `error`, and metadata files). Route entrypoints should validate or
  compose, then delegate.
- `src/features/<feature>` owns code that changes for one business capability.
  A feature may contain only the subfolders it needs, such as `components` or
  `server`.
- `src/components` contains genuinely reusable, domain-neutral presentation.
- `src/i18n` contains locale catalogs and the shared localization boundary.
- `src/lib` contains reusable code that is safe outside server infrastructure.
- `src/server` contains database, email-provider, security, HTTP, and shared
  domain infrastructure. Client Components must never import from it.
- `tests/unit` mirrors the source ownership boundaries. `tests/e2e` exercises
  rendered pages and public HTTP behavior.

## Dependency direction

```text
shared components / lib / i18n
              ↓
           features
              ↓
             app

server infrastructure ← feature server modules ← app route handlers
```

Do not import reusable code from `src/app`; move it to a feature or shared
folder. Avoid mixed client/server barrel exports, and import modules directly so
the React client boundary stays visible.

## API response contract

- Successful JSON responses use `{ "data": ... }`.
- Error responses use the RFC 9457 `application/problem+json` media type with
  `type`, `title`, `status`, and the stable Bill Bee `code` extension.
- Route Handlers must export each HTTP method through
  `withApiErrorHandling(...)`. The wrapper preserves Next.js framework control
  flow and normalizes application exceptions without exposing internal details.

## Naming

- Use kebab-case for source files and folders.
- Use route groups such as `(marketing)`, `(auth)`, and `(workspace)` to express
  site sections without changing their URLs.
- Use `_components` only for implementation details owned by one route segment
  or route group.

## References

- [Next.js project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [Next.js `src` folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [Next.js server/client boundaries](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js backend-for-frontend guidance](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [Bulletproof React project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md)
