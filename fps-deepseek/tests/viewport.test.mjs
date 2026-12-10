import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('canvas CSS size stays at the viewport when its drawing buffer is scaled', async () => {
  const html = await readFile(new URL('../project/index.html', import.meta.url), 'utf8');
  const canvasStyles = html.match(/#game\s*\{([^}]+)\}/)?.[1] ?? '';
  assert.match(canvasStyles, /(?:^|;)\s*width\s*:\s*100%\s*;/);
  assert.match(canvasStyles, /(?:^|;)\s*height\s*:\s*100%\s*;/);
});
