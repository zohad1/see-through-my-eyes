import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expect, test } from 'vitest';
import { look, report } from '../src/look.ts';
import { options } from '../src/options.ts';

const clinic = (name: string) =>
  pathToFileURL(
    fileURLToPath(new URL(`../../../apps/web/public/clinic/${name}.html`, import.meta.url)),
  ).href;

test('most text on the usual page is lost at 200%, and none on the repaired page', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'look-'));
  try {
    const run = async (name: string) => {
      const chosen = options([clinic(name), '--out', join(folder, 'seen.png')]);
      const result = await look(chosen);
      return { ...result, said: report(result, chosen) };
    };
    const usual = await run('usual');
    const repaired = await run('repaired');
    expect(usual.said).toMatch(/"Fri 08:00-14:00" {2}contrast 55%, needs [23]\d0%/);
    expect(usual.lost.length / usual.all).toBeGreaterThan(0.7);
    expect(repaired.said).toMatch(/All \d+ texts can be read at 200%/);
  } finally {
    await rm(folder, { recursive: true });
  }
}, 60_000);
