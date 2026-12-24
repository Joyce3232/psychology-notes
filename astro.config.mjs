import { defineConfig } from 'astro/config';
// GitHub Pages 專案網站需要 BASE_PATH=/儲存庫名稱;部署流程會自動帶入。
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
});
