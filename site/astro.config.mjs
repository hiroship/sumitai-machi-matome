import { defineConfig } from 'astro/config';

export default defineConfig({
  // ドメイン確定後に差し替える
  site: 'https://example.com',
  trailingSlash: 'always',
});
