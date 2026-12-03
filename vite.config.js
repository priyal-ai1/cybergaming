import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// On Vercel, the site address is filled in automatically so LinkedIn link
// previews (og:image) work. Locally it falls back to a relative path.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : '';

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', site),
    },
  ],
});
