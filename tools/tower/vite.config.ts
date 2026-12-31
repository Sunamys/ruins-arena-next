import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
/** The game as it is, with `stage.ts` beside it, to look at what is made for the tower before it is in the game: npx vite build --config tools/tower/vite.config.ts. Goes to dist/tower and never to the play link. */
export default defineConfig({ base: './', build: { outDir: 'dist/tower' }, plugins: [{ name: 'stage', transformIndexHtml: { order: 'pre', handler: h => h.replace('</body>', '<script type="module" src="/tools/tower/stage.ts"></script></body>') } }, viteSingleFile()] });
