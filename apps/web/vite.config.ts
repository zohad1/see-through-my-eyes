import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Also in vercel.json. The clinic is shown in a frame, so this site may frame itself. */
const headers = {
  'Content-Security-Policy':
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
};

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  build: { assetsInlineLimit: 0 },
  preview: { headers },
});
