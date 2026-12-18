import { describe, expect, it } from 'vitest';
import { openFile, readPayload, seal, unlock, userId } from './vault';

const bytes = (s: string) => new TextEncoder().encode(s);

describe('private vault', () => {
  it('opens for each listed person and for nobody else', async () => {
    const { vault, files } = await seal({
      projects: { 'modular-data-centre': { en: { facts: [['Client', 'Example']], paragraphs: ['Full brief'] }, images: [{ file: 'p/plan.png', type: 'image/png', alt: { en: 'Plan', fa: 'پلان' } }] } },
      files: { 'p/plan.png': bytes('PNGDATA') },
      users: [{ username: 'Reviewer', password: 'correct horse battery' }, { username: 'second', password: 'another long secret' }],
      iterations: 1000,
    });
    // Nothing readable in what gets published.
    const published = JSON.stringify(vault) + Object.keys(files).join();
    for (const secret of ['Example', 'Full brief', 'Reviewer', 'plan.png', 'correct horse']) expect(published).not.toContain(secret);
    expect(vault.slugs).toEqual(['modular-data-centre']);

    const key = await unlock(vault, '  reviewer ', 'correct horse battery');
    expect(key).not.toBeNull();
    const payload = await readPayload(vault, key!);
    expect(payload.projects['modular-data-centre']?.en?.paragraphs).toEqual(['Full brief']);
    const img = payload.projects['modular-data-centre']!.images![0]!;
    const sealed = files[img.file]!;
    expect(new TextDecoder().decode(await openFile(key!, sealed.buffer))).toBe('PNGDATA');

    expect(await unlock(vault, 'second', 'another long secret')).not.toBeNull();
    expect(await unlock(vault, 'reviewer', 'wrong password!!')).toBeNull();
    expect(await unlock(vault, 'second', 'correct horse battery')).toBeNull();
    expect(await unlock(vault, 'stranger', 'correct horse battery')).toBeNull();
  });

  it('hides usernames behind a salted id', async () => {
    expect(await userId('A', 's1')).toBe(await userId(' a ', 's1'));
    expect(await userId('a', 's1')).not.toBe(await userId('a', 's2'));
  });
});
