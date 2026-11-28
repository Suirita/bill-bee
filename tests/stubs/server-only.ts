// Next.js replaces the `server-only` marker through the React Server export
// condition. Vitest runs these unit tests directly in Node, so it needs an
// inert equivalent while preserving the production import boundary.
export {};
