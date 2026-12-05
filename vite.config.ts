import { defineConfig } from 'vite';

export default defineConfig({
  build: { target: 'es2022', sourcemap: true },
  // /mnt/d (WSL → Windows drive) doesn't deliver inotify events; poll so dev edits reload.
  server: { watch: { usePolling: true, interval: 300 } },
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
  },
} as any);
