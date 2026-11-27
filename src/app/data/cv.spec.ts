import { CONTESTS, EMPLOYMENT, PROJECTS, SKILLS, findProject, ordinalSuffix } from './cv';

const YEAR_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

describe('ordinalSuffix', () => {
  it.each([
    [1, 'st'],
    [2, 'nd'],
    [3, 'rd'],
    [4, 'th'],
    [11, 'th'],
    [12, 'th'],
    [13, 'th'],
    [21, 'st'],
    [22, 'nd'],
    [111, 'th'],
  ])('%i -> %s', (n, suffix) => {
    expect(ordinalSuffix(n)).toBe(suffix);
  });
});

describe('findProject', () => {
  it('finds a project by slug', () => {
    expect(findProject('beps-action-manager')?.name).toBe('BEPS Action Manager');
  });

  it('returns undefined for unknown or missing slugs', () => {
    expect(findProject('nope')).toBeUndefined();
    expect(findProject(null)).toBeUndefined();
  });
});

// These guard the content file: a typo in cv.ts should fail CI, not break the live site.
describe('CV content', () => {
  it('uses valid YYYY-MM dates for every role', () => {
    for (const role of EMPLOYMENT.roles) {
      expect(role.start).toMatch(YEAR_MONTH);
      if (role.end) expect(role.end).toMatch(YEAR_MONTH);
    }
  });

  it('lists roles newest first, with only the first one open-ended', () => {
    const starts = EMPLOYMENT.roles.map((r) => r.start);
    expect([...starts].sort().reverse()).toEqual(starts);
    expect(EMPLOYMENT.roles.filter((r) => !r.end)).toHaveLength(1);
    expect(EMPLOYMENT.roles[0].end).toBeUndefined();
  });

  it('gives every project a unique, URL-safe slug', () => {
    const slugs = PROJECTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('links every project and contest over http(s)', () => {
    for (const p of PROJECTS) expect(p.videoUrl).toMatch(/^https:\/\//);
    for (const c of CONTESTS) expect(c.standingsUrl).toMatch(/^https?:\/\//);
  });

  it('has one tier per skill level', () => {
    expect(SKILLS.map((s) => s.level)).toEqual(['Expert', 'Advanced', 'Familiar']);
  });
});
