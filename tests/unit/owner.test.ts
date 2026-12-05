import { describe, expect, it, vi } from 'vitest';
import { OwnerRegistry, baseOwnerOf, ownerOf } from '../../src/lib/owner';

/** Lastništvo konteksta plošče (D-060). */
describe('board context owner', () => {
  it('is derived from the mode and the learning activity', () => {
    expect(baseOwnerOf('explore', 'tour')).toBe('explore');
    expect(baseOwnerOf('compare', 'quiz')).toBe('compare');
    expect(baseOwnerOf('learn', 'quiz')).toBe('quiz');
    expect(baseOwnerOf('learn', 'tour')).toBe('tour');
  });

  it('the helper overlay owns the board only in learning mode', () => {
    expect(ownerOf('learn', 'quiz', 'helper')).toBe('helper');
    expect(ownerOf('learn', 'tour', null)).toBe('tour');
    expect(ownerOf('explore', 'quiz', 'helper')).toBe('explore');
    expect(ownerOf('compare', 'quiz', 'helper')).toBe('compare');
  });
});

describe('owner registry', () => {
  it('registers and unregisters an owner', () => {
    const r = new OwnerRegistry();
    const api = { restore: vi.fn() };
    const off = r.register('quiz', api);
    expect(r.get('quiz')).toBe(api);
    expect(off()).toBe(true);
    expect(r.get('quiz')).toBeUndefined();
    expect(off()).toBe(false);
  });

  it('a stale unregister does not remove a newer registration (remount)', () => {
    const r = new OwnerRegistry();
    const first = { restore: vi.fn() };
    const second = { restore: vi.fn() };
    const offFirst = r.register('tour', first);
    r.register('tour', second);
    expect(offFirst()).toBe(false);
    expect(r.get('tour')).toBe(second);
  });
});
