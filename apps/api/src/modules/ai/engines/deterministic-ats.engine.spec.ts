import { extractSignalsFromRawText } from '../extractors/cv-text.extractor';
import { evaluateJobMatchDeterministic, type JobMatchContext } from './deterministic-ats.engine';

const job: JobMatchContext = {
  jobId: 'job-1',
  jobTitle: 'Thực tập sinh Kiểm thử phần mềm',
  description: 'Kiểm thử web, viết test case, tự động hoá bằng Playwright.',
  requirements: 'Biết SQL cơ bản.',
  requiredSkills: ['Kiểm thử thủ công', 'Playwright (kiểm thử tự động)', 'SQL'],
  preferredSkills: ['Git'],
  skillAliases: {
    'Kiểm thử thủ công': ['Kiểm thử thủ công', 'Manual Testing', 'manual testing'],
    'Playwright (kiểm thử tự động)': [
      'Playwright (kiểm thử tự động)',
      'Playwright (test automation)',
    ],
    SQL: ['SQL'],
    Git: ['Git'],
  },
};

const cv = extractSignalsFromRawText(
  'Trần Minh Khoa\nKỹ năng: manual testing, Playwright (TypeScript), SQL, Git\nDự án: viết 120 test case.',
);

describe('evaluateJobMatchDeterministic: so khớp kỹ năng', () => {
  it('nhận tên tiếng Anh và tên bỏ phần trong ngoặc', () => {
    const res = evaluateJobMatchDeterministic(cv, job, 'vi');
    expect(res.missingSkills).toEqual([]);
    expect(res.matchedSkills).toEqual(
      expect.arrayContaining(['Kiểm thử thủ công', 'Playwright (kiểm thử tự động)', 'SQL', 'Git']),
    );
  });

  it('tính kỹ năng có trong hồ sơ và nhắc ghi vào CV', () => {
    const bare = extractSignalsFromRawText('Trần Minh Khoa\nKỹ năng: SQL, Git');
    const res = evaluateJobMatchDeterministic(
      bare,
      { ...job, profileSkills: ['Kiểm thử thủ công'] },
      'vi',
    );
    expect(res.matchedSkills).toContain('Kiểm thử thủ công');
    expect(res.missingSkills).toEqual(['Playwright (kiểm thử tự động)']);
    expect(res.recommendations.join(' ')).toContain('CV chưa ghi');
  });
});
