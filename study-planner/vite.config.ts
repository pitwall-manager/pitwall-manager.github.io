/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** 빌드 결과(폰트 조각 제외) + public 파일로 서비스 워커를 만든다 */
function serviceWorker(): Plugin {
  return {
    name: 'planner-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const walk = (dir: string): string[] =>
        readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [relative('public', join(dir, f))]));
      const files = [...new Set(['./', 'index.html', ...walk('public'), ...Object.keys(bundle)])]
        .map((f) => f.split('\\').join('/'))
        .filter((f) => !/\.(woff2?|map)$/.test(f) && !f.startsWith('music/')); // 음악은 들을 때 저장
      const version = createHash('sha1').update(files.join('|')).digest('hex').slice(0, 10);
      const src = readFileSync('sw-template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__FONTS__', JSON.stringify(Object.keys(bundle).filter((f) => f.endsWith('.woff2')).map((f) => `./${f}`)))
        .replace('__PRECACHE__', JSON.stringify(files.map((f) => (f.startsWith('.') ? f : `./${f}`))));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: src });
    },
  };
}

// base './' → 어느 경로(예: GitHub Pages의 /planner/)에 올려도 동작
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  build: { outDir: 'dist', target: 'es2020', assetsInlineLimit: 0 }, // 폰트 서브셋은 인라인하지 않고 필요한 조각만 받기
  test: { environment: 'node' },
});
