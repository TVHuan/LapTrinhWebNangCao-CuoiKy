'use client';
import { useEffect, useState, useTransition, useRef, useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ReduxProvider } from '@/providers/redux-provider';
import { useDraftStorage } from '@/hooks/use-draft-storage';
import type { CandidateProfile, SkillItem, LocationItem, IndustryItem } from '@ltwnc/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { hydrate, saveStep, clearStep } from '@/store/slices/profile-draft-slice';
import { useDebounce } from '@/hooks/use-debounce';
import { usePagination } from '@/hooks/use-pagination';
import { saveProfile, type ProfileState } from './actions';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { MonthPicker } from '@/components/ui/month-picker';
import {
  initialProfile,
  readDraft,
  draftKey,
  steps,
  type Step,
  type ProfileModel,
} from './profile-draft';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
function Field({
  name,
  label,
  value,
  onChange,
  type = 'text',
  locale = 'vi',
  placeholder,
  error,
  required = false,
}: {
  name: string;
  label: string;
  value: string | number | null | undefined;
  onChange: (v: string) => void;
  type?: string;
  locale?: Locale;
  placeholder?: string;
  error?: string;
  required?: boolean;
}) {
  if (type === 'date')
    return (
      <div className="field">
        <DatePicker
          label={label}
          locale={locale}
          value={String(value ?? '')}
          onChange={onChange}
          error={error}
        />
      </div>
    );
  if (type === 'month')
    return (
      <div className="field">
        <MonthPicker
          label={label}
          locale={locale}
          value={String(value ?? '')}
          onChange={onChange}
          error={error}
        />
      </div>
    );
  return (
    <div className="field">
      <Input
        id={name}
        name={name}
        type={type}
        label={label}
        placeholder={placeholder}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        error={error}
        required={required}
        step={type === 'number' ? '0.01' : undefined}
      />
    </div>
  );
}
const EMPTY_DRAFT: Partial<ProfileModel> = {};
function ReadyProfileEditor({
  locale,
  userId,
  profile,
  skills,
  locations,
  industries = [],
  initialStep = 'basic',
  returnTo,
}: {
  locale: Locale;
  userId: string;
  profile: CandidateProfile;
  skills: SkillItem[];
  locations: LocationItem[];
  industries?: IndustryItem[];
  initialStep?: Step;
  returnTo?: string;
}) {
  const t = dictionary(locale),
    vi = locale === 'vi',
    dispatch = useAppDispatch(),
    [step, setStep] = useState<Step>(initialStep),
    [serverProfile, setServerProfile] = useState(profile),
    [localError, setLocalError] = useState(''),
    [result, setResult] = useState<ProfileState>({}),
    [pending, startTransition] = useTransition(),
    [search, setSearch] = useState(''),
    focus = useRef<HTMLDivElement>(null);
  const draft = useAppSelector((state) => state.profileDraft);
  const activeDraft = draft.userId === userId ? draft.steps : EMPTY_DRAFT;
  const initial = useMemo(() => initialProfile(serverProfile), [serverProfile]);
  const model = useMemo(
    () => ({ ...initial, ...activeDraft }) as ProfileModel,
    [initial, activeDraft],
  );
  const persistedDraft = useMemo(
    () => ({ version: 1, userId, steps: activeDraft }),
    [userId, activeDraft],
  );
  const dirty = Object.keys(activeDraft).length > 0;
  const [skillIndustry, setSkillIndustry] = useState('');
  const debounced = useDebounce(search, 200),
    filtered = useMemo(
      () =>
        skills.filter(
          (s) =>
            (!skillIndustry || s.industryId === skillIndustry) &&
            s.name.toLowerCase().includes(debounced.toLowerCase()),
        ),
      [skills, debounced, skillIndustry],
    ),
    pagination = usePagination(filtered, 8);
  const labels = {
    basic: vi ? 'Thông tin cơ bản' : 'Basic information',
    education: vi ? 'Học vấn' : 'Education',
    skills: vi ? 'Kỹ năng' : 'Skills',
    projects: vi ? 'Dự án (tùy chọn)' : 'Projects (optional)',
  };
  useEffect(() => {
    // Render the server profile immediately. Restore only once per account after
    // hydration; switching local steps must not remount or wait for storage.
    let restored: Partial<ProfileModel> = {};
    let storageError = false;
    try {
      restored = readDraft(localStorage.getItem(draftKey(userId)), userId) ?? {};
    } catch {
      storageError = true;
    }
    dispatch(hydrate({ userId, version: 1, steps: restored, storageError }));
  }, [userId, dispatch]);
  useEffect(() => {
    if (result.error && !pending)
      (
        focus.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        focus.current?.querySelector<HTMLElement>('[role="alert"]')
      )?.focus();
  }, [result, pending]);
  function update<K extends Step>(key: K, value: ProfileModel[K]) {
    dispatch(saveStep({ userId, step: key, value }));
  }
  useDraftStorage(draftKey(userId), persistedDraft, draft.userId === userId, () =>
    setLocalError(vi ? 'Không lưu được nháp trên thiết bị này.' : 'Unable to save a local draft.'),
  );

  function submit() {
    setResult({});
    startTransition(async () => {
      try {
        const r = await saveProfile(locale, step, model[step]);
        setResult(r);
        if (r.profile) {
          setServerProfile(r.profile);
          dispatch(clearStep(step));
          try {
            const saved = readDraft(localStorage.getItem(draftKey(userId)), userId) ?? {};
            delete saved[step];
            localStorage.setItem(
              draftKey(userId),
              JSON.stringify({ version: 1, userId, steps: saved }),
            );
          } catch {}
          // Lưu xong thì sang bước kế tiếp (trừ bước cuối), giữ thông báo "đã lưu".
          const next = steps[steps.indexOf(step) + 1];
          if (next) {
            setStep(next);
            focus.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      } catch {
        setResult({
          error: vi
            ? 'Không lưu được. Nháp vẫn ở thiết bị này.'
            : 'Unable to save. Your draft remains on this device.',
        });
      }
    });
  }
  const basic = model.basic,
    education = model.education.items,
    projects = model.projects.items,
    error = (path: string) => result.fields?.[path];
  return (
    <>
      <section
        className="profile-progress"
        aria-label={vi ? 'Tiến độ hồ sơ đã lưu' : 'Saved profile progress'}
      >
        <div className="profile-progress-heading">
          <strong>{serverProfile.completion.percent}%</strong>
          <span>{vi ? 'hồ sơ đã hoàn thành' : 'profile completed'}</span>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label={vi ? 'Tiến độ hồ sơ đã lưu' : 'Saved profile progress'}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={serverProfile.completion.percent}
        >
          <span style={{ width: `${serverProfile.completion.percent}%` }} />
        </div>
        <p>
          {serverProfile.completion.canApply
            ? vi
              ? 'Bạn đã hoàn thành các bước bắt buộc để ứng tuyển. Dự án là tùy chọn.'
              : 'Your required steps are complete. Projects are optional.'
            : vi
              ? 'Lưu thông tin cơ bản, học vấn và ít nhất một kỹ năng để bắt đầu ứng tuyển.'
              : 'Save your basic information, education and at least one skill to start applying.'}
        </p>
      </section>
      <div className="step-nav" aria-label={t.profile}>
        {steps.map((s, i) => (
          <button
            type="button"
            key={s}
            aria-current={step === s ? 'step' : undefined}
            disabled={pending}
            onClick={() => {
              setStep(s);
              setResult({});
            }}
          >
            {i + 1}. {labels[s]}
          </button>
        ))}
      </div>
      <div className="panel" ref={focus}>
        <h2>{labels[step]}</h2>
        <p className="text-xs mb-5" role="status">
          {localError ||
            (draft.userId === userId && draft.storageError
              ? vi
                ? 'Không thể đọc nháp trên thiết bị.'
                : 'Local draft storage is unavailable.'
              : '') ||
            (dirty
              ? vi
                ? 'Có nháp trên thiết bị · Chưa đồng bộ lên tài khoản'
                : 'Local draft · Not yet saved to your account'
              : vi
                ? 'Thông tin đã lưu trên tài khoản'
                : 'Saved account information')}
        </p>
        {result.error && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {result.error}
          </div>
        )}
        {result.success && (
          <div className="feedback" role="status">
            {result.success}
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
            {step === 'basic' && (
              <>
                <Field
                  name="headline"
                  label={vi ? 'Tiêu đề giới thiệu *' : 'Professional headline *'}
                  placeholder={
                    vi
                      ? 'VD: Sinh viên năm 4 CNTT – Thực tập sinh Frontend'
                      : 'e.g. Final-year CS student – Frontend Intern'
                  }
                  value={basic.headline}
                  required
                  error={error('headline')}
                  onChange={(v) => update('basic', { ...basic, headline: v })}
                />
                <div className="form-grid">
                  <Field
                    name="phone"
                    label={vi ? 'Số điện thoại' : 'Phone'}
                    placeholder={vi ? 'VD: 0912 345 678' : 'e.g. +84 912 345 678'}
                    type="tel"
                    value={basic.phone}
                    error={error('phone')}
                    onChange={(v) => update('basic', { ...basic, phone: v || null })}
                  />
                  <Field
                    name="dateOfBirth"
                    label={vi ? 'Ngày sinh' : 'Date of birth'}
                    type="date"
                    locale={locale}
                    value={basic.dateOfBirth}
                    error={error('dateOfBirth')}
                    onChange={(v) => update('basic', { ...basic, dateOfBirth: v || null })}
                  />
                </div>
                <div className="field">
                  <Select
                    id="locationId"
                    label={t.location}
                    placeholder={vi ? 'Chọn tỉnh/thành phố' : 'Select a location'}
                    value={basic.locationId ?? ''}
                    onValueChange={(value) =>
                      update('basic', { ...basic, locationId: value || null })
                    }
                    options={locations.map((location) => ({
                      value: location.id,
                      label: location.name,
                    }))}
                    error={error('locationId')}
                  />
                </div>
                <div className="field">
                  <Textarea
                    id="about"
                    label={vi ? 'Giới thiệu bản thân' : 'About you'}
                    placeholder={
                      vi
                        ? 'Giới thiệu ngắn về định hướng nghề nghiệp, thế mạnh và mục tiêu thực tập của bạn...'
                        : 'Share a brief summary of your background, strengths, and internship goals...'
                    }
                    value={basic.about ?? ''}
                    maxLength={3000}
                    rows={4}
                    onChange={(event) => update('basic', { ...basic, about: event.target.value })}
                    error={error('about')}
                  />
                </div>
                <h3 className="mb-4">{vi ? 'Liên kết cá nhân' : 'Personal links'}</h3>
                {basic.links.map((link, i) => (
                  <div className="repeat-group" key={i}>
                    <Field
                      name={`links.${i}.label`}
                      label={vi ? 'Tên liên kết' : 'Link label'}
                      placeholder={
                        vi ? 'VD: GitHub, LinkedIn, Portfolio' : 'e.g. GitHub, Portfolio'
                      }
                      value={link.label}
                      error={error(`links.${i}.label`)}
                      onChange={(v) =>
                        update('basic', {
                          ...basic,
                          links: basic.links.map((l, n) => (n === i ? { ...l, label: v } : l)),
                        })
                      }
                    />
                    <Field
                      name={`links.${i}.url`}
                      label="URL"
                      placeholder="https://github.com/username"
                      type="url"
                      value={link.url}
                      error={error(`links.${i}.url`)}
                      onChange={(v) =>
                        update('basic', {
                          ...basic,
                          links: basic.links.map((l, n) => (n === i ? { ...l, url: v } : l)),
                        })
                      }
                    />
                    <button
                      type="button"
                      className="text-link"
                      onClick={() =>
                        update('basic', { ...basic, links: basic.links.filter((_, n) => n !== i) })
                      }
                    >
                      {t.remove}
                    </button>
                  </div>
                ))}
                {basic.links.length < 5 && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() =>
                      update('basic', { ...basic, links: [...basic.links, { label: '', url: '' }] })
                    }
                  >
                    + {vi ? 'Thêm liên kết' : 'Add link'}
                  </button>
                )}
              </>
            )}
            {step === 'education' && (
              <>
                {education.map((item, i) => (
                  <div className="repeat-group" key={i}>
                    <div className="flex justify-between mb-4">
                      <h3>
                        {vi ? 'Học vấn' : 'Education'} {i + 1}
                      </h3>
                      <button
                        className="text-link"
                        type="button"
                        onClick={() =>
                          update('education', { items: education.filter((_, n) => n !== i) })
                        }
                      >
                        {t.remove}
                      </button>
                    </div>
                    <Field
                      name={`items.${i}.school`}
                      label={vi ? 'Trường *' : 'School *'}
                      placeholder={
                        vi
                          ? 'VD: Học viện Công nghệ Bưu chính Viễn thông'
                          : 'e.g. Hanoi University of Science and Technology'
                      }
                      required
                      value={item.school}
                      error={error(`items.${i}.school`)}
                      onChange={(v) =>
                        update('education', {
                          items: education.map((x, n) => (n === i ? { ...x, school: v } : x)),
                        })
                      }
                    />
                    <div className="form-grid">
                      {(['major', 'degree'] as const).map((k) => (
                        <Field
                          key={k}
                          name={`items.${i}.${k}`}
                          label={
                            k === 'major'
                              ? vi
                                ? 'Ngành học'
                                : 'Major'
                              : vi
                                ? 'Bằng cấp'
                                : 'Degree'
                          }
                          placeholder={
                            k === 'major'
                              ? vi
                                ? 'VD: Công nghệ thông tin'
                                : 'e.g. Computer Science'
                              : vi
                                ? 'VD: Cử nhân / Kỹ sư'
                                : 'e.g. Bachelor of Science'
                          }
                          value={item[k]}
                          error={error(`items.${i}.${k}`)}
                          onChange={(v) =>
                            update('education', {
                              items: education.map((x, n) => (n === i ? { ...x, [k]: v } : x)),
                            })
                          }
                        />
                      ))}
                      {(['startDate', 'endDate'] as const).map((k) => (
                        <Field
                          key={k}
                          name={`items.${i}.${k}`}
                          label={
                            k === 'startDate'
                              ? vi
                                ? 'Bắt đầu *'
                                : 'Start *'
                              : vi
                                ? 'Kết thúc (trống nếu đang học)'
                                : 'End (blank if ongoing)'
                          }
                          type="month"
                          value={item[k]}
                          required={k === 'startDate'}
                          error={error(`items.${i}.${k}`)}
                          onChange={(v) =>
                            update('education', {
                              items: education.map((x, n) =>
                                n === i ? { ...x, [k]: v || null } : x,
                              ),
                            })
                          }
                        />
                      ))}
                    </div>
                    <Field
                      name={`items.${i}.gpa`}
                      label="GPA (0–4)"
                      placeholder="VD: 3.45"
                      type="number"
                      value={item.gpa}
                      error={error(`items.${i}.gpa`)}
                      onChange={(v) =>
                        update('education', {
                          items: education.map((x, n) =>
                            n === i ? { ...x, gpa: v === '' ? null : Number(v) } : x,
                          ),
                        })
                      }
                    />
                  </div>
                ))}
                {error('items') && (
                  <p role="alert" className="field-error mb-3">
                    {error('items')}
                  </p>
                )}
                {education.length < 10 && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() =>
                      update('education', {
                        items: [
                          ...education,
                          {
                            school: '',
                            major: null,
                            degree: null,
                            startDate: '',
                            endDate: null,
                            gpa: null,
                          },
                        ],
                      })
                    }
                  >
                    + {vi ? 'Thêm học vấn' : 'Add education'}
                  </button>
                )}
              </>
            )}
            {step === 'skills' && (
              <>
                <Select
                  label={vi ? 'Lĩnh vực kỹ năng' : 'Skill industry'}
                  placeholder={vi ? 'Tất cả lĩnh vực' : 'All industries'}
                  value={skillIndustry}
                  onValueChange={setSkillIndustry}
                  options={industries.map((industry) => ({
                    value: industry.id,
                    label: industry.name,
                  }))}
                />
                <p className="text-sm mb-4">
                  {vi
                    ? 'Chọn ít nhất một kỹ năng. Tự đánh giá từ 1 (mới học) đến 5 (thành thạo).'
                    : 'Choose at least one skill. Rate yourself from 1 (beginner) to 5 (proficient).'}
                </p>
                <div className="field">
                  <Input
                    label={vi ? 'Tìm kỹ năng' : 'Find a skill'}
                    placeholder={
                      vi
                        ? 'Nhập tên kỹ năng cần tìm (VD: React, Node.js)...'
                        : 'Type a skill name (e.g. React, Node.js)...'
                    }
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      pagination.goToPage(1);
                    }}
                  />
                </div>
                {error('items') && (
                  <p className="field-error mb-4" role="alert" tabIndex={-1}>
                    {error('items')}
                  </p>
                )}
                <div className="tags">
                  {model.skills.items.map((x) => (
                    <span key={x.skillId}>
                      {skills.find((s) => s.id === x.skillId)?.name ?? x.skillId} · {x.level}/5
                    </span>
                  ))}
                </div>
                {pagination.currentItems.map((skill) => {
                  const selected = model.skills.items.find((x) => x.skillId === skill.id);
                  return (
                    <div className="row-card" key={skill.id}>
                      <Checkbox
                        label={skill.name}
                        checked={!!selected}
                        onChange={(event) =>
                          update('skills', {
                            items: event.target.checked
                              ? [...model.skills.items, { skillId: skill.id, level: 1 }]
                              : model.skills.items.filter((x) => x.skillId !== skill.id),
                          })
                        }
                      />
                      {selected && (
                        <Select
                          ariaLabel={`${skill.name} ${vi ? 'mức độ' : 'level'}`}
                          value={String(selected.level)}
                          options={[1, 2, 3, 4, 5].map((level) => ({
                            value: String(level),
                            label: `${level}/5`,
                          }))}
                          className="w-24"
                          onValueChange={(value) =>
                            update('skills', {
                              items: model.skills.items.map((x) =>
                                x.skillId === skill.id ? { ...x, level: Number(value) } : x,
                              ),
                            })
                          }
                        />
                      )}
                    </div>
                  );
                })}
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={pagination.currentPage === 1}
                    onClick={() => pagination.goToPage(pagination.currentPage - 1)}
                  >
                    {t.previous}
                  </button>
                  <span className="text-xs">
                    {pagination.currentPage}/{pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline"
                    disabled={pagination.currentPage === pagination.totalPages}
                    onClick={() => pagination.goToPage(pagination.currentPage + 1)}
                  >
                    {t.next}
                  </button>
                </div>
              </>
            )}
            {step === 'projects' && (
              <>
                <p className="text-sm mb-5">
                  {vi
                    ? 'Dự án không bắt buộc để ứng tuyển.'
                    : 'Projects are optional when applying.'}
                </p>
                {projects.map((item, i) => (
                  <div className="repeat-group" key={i}>
                    <div className="flex justify-between mb-4">
                      <h3>
                        {vi ? 'Dự án' : 'Project'} {i + 1}
                      </h3>
                      <button
                        className="text-link"
                        type="button"
                        onClick={() =>
                          update('projects', { items: projects.filter((_, n) => n !== i) })
                        }
                      >
                        {t.remove}
                      </button>
                    </div>
                    {(['name', 'role', 'url'] as const).map((k) => (
                      <Field
                        key={k}
                        name={`items.${i}.${k}`}
                        label={
                          k === 'name'
                            ? vi
                              ? 'Tên dự án *'
                              : 'Project name *'
                            : k === 'role'
                              ? vi
                                ? 'Vai trò'
                                : 'Role'
                              : 'URL'
                        }
                        placeholder={
                          k === 'name'
                            ? vi
                              ? 'VD: InternPath – Cổng tuyển dụng thực tập'
                              : 'e.g. InternPath – Internship Portal'
                            : k === 'role'
                              ? vi
                                ? 'VD: Full-stack Developer'
                                : 'e.g. Full-stack Developer'
                              : 'https://github.com/username/project'
                        }
                        type={k === 'url' ? 'url' : 'text'}
                        value={item[k]}
                        required={k === 'name'}
                        error={error(`items.${i}.${k}`)}
                        onChange={(v) =>
                          update('projects', {
                            items: projects.map((x, n) => (n === i ? { ...x, [k]: v || null } : x)),
                          })
                        }
                      />
                    ))}
                    <Field
                      name={`items.${i}.techStack`}
                      label={
                        vi
                          ? 'Công nghệ (phân cách bằng dấu phẩy)'
                          : 'Technologies (comma-separated)'
                      }
                      placeholder={
                        vi
                          ? 'VD: Next.js, TypeScript, NestJS, PostgreSQL'
                          : 'e.g. Next.js, TypeScript, NestJS, PostgreSQL'
                      }
                      value={item.techStack.join(', ')}
                      error={
                        error(`items.${i}.techStack`) ??
                        Object.entries(result.fields ?? {}).find(([key]) =>
                          key.startsWith(`items.${i}.techStack.`),
                        )?.[1]
                      }
                      onChange={(v) =>
                        update('projects', {
                          items: projects.map((x, n) =>
                            n === i ? { ...x, techStack: v.split(',').map((s) => s.trim()) } : x,
                          ),
                        })
                      }
                    />
                    <div className="field">
                      <Textarea
                        id={`items.${i}.description`}
                        label={vi ? 'Mô tả' : 'Description'}
                        placeholder={
                          vi
                            ? 'Mô tả bài toán, công việc bạn đảm nhiệm và kết quả đạt được...'
                            : 'Describe the problem, your responsibilities, and key outcomes...'
                        }
                        maxLength={3000}
                        rows={3}
                        value={item.description ?? ''}
                        error={error(`items.${i}.description`)}
                        onChange={(event) =>
                          update('projects', {
                            items: projects.map((x, n) =>
                              n === i ? { ...x, description: event.target.value } : x,
                            ),
                          })
                        }
                      />
                    </div>
                    <div className="form-grid">
                      {(['startDate', 'endDate'] as const).map((k) => (
                        <Field
                          key={k}
                          name={`items.${i}.${k}`}
                          label={
                            k === 'startDate' ? (vi ? 'Bắt đầu' : 'Start') : vi ? 'Kết thúc' : 'End'
                          }
                          type="month"
                          value={item[k]}
                          error={error(`items.${i}.${k}`)}
                          onChange={(v) =>
                            update('projects', {
                              items: projects.map((x, n) =>
                                n === i ? { ...x, [k]: v || null } : x,
                              ),
                            })
                          }
                        />
                      ))}
                    </div>
                  </div>
                ))}
                {projects.length < 10 && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() =>
                      update('projects', {
                        items: [
                          ...projects,
                          {
                            name: '',
                            role: null,
                            description: null,
                            techStack: [],
                            url: null,
                            startDate: null,
                            endDate: null,
                          },
                        ],
                      })
                    }
                  >
                    + {vi ? 'Thêm dự án' : 'Add project'}
                  </button>
                )}
              </>
            )}
            <div className="form-actions items-center justify-center gap-3">
              <button
                type="button"
                className="btn btn-outline px-3.5"
                aria-label={t.previous}
                title={t.previous}
                disabled={steps.indexOf(step) === 0}
                onClick={() => {
                  setStep(steps[steps.indexOf(step) - 1]);
                  setResult({});
                }}
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <button className="btn btn-primary" disabled={pending} aria-busy={pending}>
                {pending ? t.pending : t.save}
              </button>
              <button
                type="button"
                className="btn btn-outline px-3.5"
                aria-label={t.next}
                title={t.next}
                disabled={steps.indexOf(step) === steps.length - 1}
                onClick={() => {
                  setStep(steps[steps.indexOf(step) + 1]);
                  setResult({});
                }}
              >
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </fieldset>
        </form>
        {returnTo && (
          <Link className="text-link mt-6" href={returnTo}>
            {vi ? 'Quay lại tin tuyển dụng' : 'Back to the opportunity'} →
          </Link>
        )}
      </div>
    </>
  );
}

export default function ProfileEditor(props: Parameters<typeof ReadyProfileEditor>[0]) {
  return (
    <ReduxProvider key={props.userId}>
      <ReadyProfileEditor {...props} />
    </ReduxProvider>
  );
}
