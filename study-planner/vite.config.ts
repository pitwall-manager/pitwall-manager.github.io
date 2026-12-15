/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' → 어느 경로(예: GitHub Pages의 /planner/)에 올려도 동작
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', target: 'es2020', assetsInlineLimit: 0 }, // 폰트 서브셋은 인라인하지 않고 필요한 조각만 받기
  test: { environment: 'node' },
});
