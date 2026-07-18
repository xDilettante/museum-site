import { defineConfig } from 'vite';

function normalizeBase(base) {
  if (!base) return null;
  const path = base.replace(/^\/+|\/+$/g, '');
  return path ? `/${path}/` : '/';
}

export function resolveBase(environment = process.env) {
  const explicitBase = normalizeBase(environment.VITE_BASE_PATH);
  if (explicitBase) return explicitBase;

  const [owner, repository] = (environment.GITHUB_REPOSITORY ?? '').split('/');
  if (!owner || !repository) return '/';

  return repository.toLowerCase() === `${owner.toLowerCase()}.github.io`
    ? '/'
    : `/${repository}/`;
}

export default defineConfig({
  base: resolveBase(),
  server: {
    host: '127.0.0.1',
  },
  preview: {
    host: '127.0.0.1',
  },
});
