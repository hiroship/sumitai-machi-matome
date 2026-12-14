import { defineConfig } from 'astro/config';

export default defineConfig({
  // GitHub Pages。独自ドメインにするときは site を差し替え、base を消す
  site: 'https://hiroship.github.io',
  base: '/sumitai-machi-matome',
  trailingSlash: 'always',
});
