import { describe, expect, it } from 'vitest';

import type { CandidateProfile } from '@ltwnc/shared/client';

import {
  createEmptyCvContent,
  createSampleCvContent,
  profileToCvContent,
} from '@/features/cv-studio/templates';

const user = { name: 'Trần Minh Khoa', email: 'khoa@student.test', avatarUrl: null };

function profile(partial: Partial<CandidateProfile>): CandidateProfile {
  return {
    basic: null,
    education: [],
    skills: [],
    projects: [],
    ...partial,
  } as unknown as CandidateProfile;
}

describe('createEmptyCvContent', () => {
  it('has the section structure but no sample data', () => {
    const empty = createEmptyCvContent();
    expect(empty.personal.fullName).toBe('');
    expect(empty.education).toEqual([]);
    expect(empty.experience).toEqual([]);
    expect(empty.sectionOrder.length).toBeGreaterThan(0);
  });
});

describe('profileToCvContent', () => {
  it('never falls back to template sample data for a new CV', () => {
    const content = profileToCvContent(profile({}), user, 'vi');
    expect(content.personal.fullName).toBe('Trần Minh Khoa');
    expect(content.personal.phone).toBe('');
    expect(content.education).toEqual([]);
    expect(content.experience).toEqual([]);
    expect(JSON.stringify(content)).not.toContain('Nguyễn Minh Anh');
  });

  it('overwrites profile-backed sections and clears what the profile lacks', () => {
    const current = createSampleCvContent('vi');
    const content = profileToCvContent(
      profile({
        skills: [{ skillId: 's1', name: 'Playwright', level: 3 }],
      } as Partial<CandidateProfile>),
      user,
      'vi',
      current,
    );
    expect(content.skills).toEqual([{ id: 's1', name: 'Playwright', level: 3 }]);
    expect(content.education).toEqual([]);
    expect(content.projects).toEqual([]);
    expect(content.personal.summary).toBe('');
    // Mục hồ sơ không quản lý thì giữ nguyên nội dung người dùng đã nhập.
    expect(content.experience).toEqual(current.experience);
    expect(content.personal.location).toBe(current.personal.location);
  });
});
