import { describe, it, expect } from 'vitest';
import { CV_MAX_BYTES } from '@ltwnc/shared';
import { readDraft, draftKey, initialProfile } from '@/features/candidate/profile-draft';
import { validateCv } from '@/features/candidate/validation';
import reducer, { saveStep, hydrate, clearStep, clear } from '@/store/slices/profile-draft-slice';
import { profile } from '../platform/fixtures';
describe('candidate draft isolation and uploads', () => {
  it('restores an incomplete editable draft for the same account', () => {
    const steps = { basic: { headline: '', phone: null, links: [] } };
    expect(readDraft(JSON.stringify({ userId: 'a', version: 1, steps }), 'a')).toEqual(steps);
  });
  it('never restores another account draft', () =>
    expect(readDraft(JSON.stringify({ userId: 'a', version: 1, steps: {} }), 'b')).toBeNull());
  it.each([
    'not JSON',
    'null',
    '{"version":2,"userId":"a","steps":{}}',
    '{"version":1,"userId":"a","steps":{"education":null}}',
  ])('ignores malformed or old storage %s', (raw) => expect(readDraft(raw, 'a')).toBeNull());
  it('uses versioned per-user keys', () => expect(draftKey('a')).not.toBe(draftKey('b')));
  it('maps server profile into full step PUT payloads', () => {
    const model = initialProfile(profile);
    expect(model.basic.links).toEqual([]);
    expect(model.education).toEqual({ items: [] });
    expect(model.projects).toEqual({ items: [] });
  });
  it('clears cross-user redux data and only clears the saved step', () => {
    let state = reducer(
      undefined,
      saveStep({ userId: 'a', step: 'basic', value: { headline: 'A' } }),
    );
    state = reducer(state, saveStep({ userId: 'b', step: 'skills', value: { items: [] } }));
    expect(state.steps.basic).toBeUndefined();
    state = reducer(state, clearStep('skills'));
    expect(state.steps).toEqual({});
    state = reducer(state, hydrate({ userId: 'a', version: 1, steps: { basic: {} } }));
    expect(state.userId).toBe('a');
    expect(reducer(state, clear()).userId).toBe('');
  });
  it('accepts the exact maximum PDF size', () =>
    expect(
      validateCv({ name: 'CV.PDF', type: 'application/pdf', size: CV_MAX_BYTES }, 'en'),
    ).toBeNull());
  it.each([
    { name: 'cv.pdf', type: 'application/pdf', size: CV_MAX_BYTES + 1 },
    { name: 'cv.exe', type: 'application/pdf', size: 20 },
    { name: 'cv.pdf', type: 'image/png', size: 20 },
    { name: 'cv.pdf', type: 'application/pdf', size: 0 },
  ])('rejects an invalid CV %j', (file) => expect(validateCv(file, 'vi')).toBeTruthy());
});
