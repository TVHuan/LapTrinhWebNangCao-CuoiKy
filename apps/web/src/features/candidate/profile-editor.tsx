'use client';
import { useEffect, useState, useTransition, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import type { CandidateProfile, SkillItem, LocationItem } from '@ltwnc/shared';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { hydrate, saveStep, clearStep } from '@/store/slices/profile-draft-slice';
import { useDebounce } from '@/hooks/use-debounce';
import { usePagination } from '@/hooks/use-pagination';
import { saveProfile, type ProfileState } from './actions';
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
  error,
  required = false,
}: {
  name: string;
  label: string;
  value: string | number | null | undefined;
  onChange: (v: string) => void;
  type?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
        required={required}
        step={type === 'number' ? '0.01' : undefined}
      />
      {error && (
        <span className="field-error" id={`${name}-error`}>
          {error}
        </span>
      )}
    </div>
  );
}
function ReadyProfileEditor({
  locale,
  userId,
  profile,
  skills,
  locations,
  initialStep = 'basic',
  returnTo,
}: {
  locale: Locale;
  userId: string;
  profile: CandidateProfile;
  skills: SkillItem[];
  locations: LocationItem[];
  initialStep?: Step;
  returnTo?: string;
}) {
  const [restored] = useState(() => {
    try {
      return { steps: readDraft(localStorage.getItem(draftKey(userId)), userId), error: '' };
    } catch {
      return {
        steps: null,
        error:
          locale === 'vi'
            ? 'Không thể lưu nháp trên thiết bị.'
            : 'Local draft storage is unavailable.',
      };
    }
  });
  const t = dictionary(locale),
    vi = locale === 'vi',
    dispatch = useAppDispatch(),
    [step, setStep] = useState<Step>(initialStep),
    [serverProfile, setServerProfile] = useState(profile),
    [localError, setLocalError] = useState(restored.error),
    [result, setResult] = useState<ProfileState>({}),
    [pending, startTransition] = useTransition(),
    [search, setSearch] = useState(''),
    focus = useRef<HTMLDivElement>(null);
  const draft = useAppSelector((state) => state.profileDraft);
  const activeDraft = draft.userId === userId ? draft.steps : (restored.steps ?? {});
  const model = { ...initialProfile(serverProfile), ...activeDraft } as ProfileModel;
  const dirty = Object.keys(activeDraft).length > 0;
  const debounced = useDebounce(search, 200),
    filtered = skills.filter((s) => s.name.toLowerCase().includes(debounced.toLowerCase())),
    pagination = usePagination(filtered, 8);
  const labels = {
    basic: vi ? 'Thông tin cơ bản' : 'Basic information',
    education: vi ? 'Học vấn' : 'Education',
    skills: vi ? 'Kỹ năng' : 'Skills',
    projects: vi ? 'Dự án (tùy chọn)' : 'Projects (optional)',
  };
  useEffect(() => {
    dispatch(hydrate({ userId, version: 1, steps: restored.steps ?? {} }));
  }, [userId, dispatch, restored]);
  useEffect(() => {
    if (result.error && !pending)
      (
        focus.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ??
        focus.current?.querySelector<HTMLElement>('[role="alert"]')
      )?.focus();
  }, [result, pending]);
  function update<K extends Step>(key: K, value: ProfileModel[K]) {
    dispatch(saveStep({ userId, step: key, value }));
    try {
      const saved = readDraft(localStorage.getItem(draftKey(userId)), userId) ?? {};
      localStorage.setItem(
        draftKey(userId),
        JSON.stringify({ version: 1, userId, steps: { ...saved, [key]: value } }),
      );
    } catch {
      setLocalError(
        vi ? 'Không lưu được nháp trên thiết bị này.' : 'Unable to save a local draft.',
      );
    }
  }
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
                  value={basic.headline}
                  required
                  error={error('headline')}
                  onChange={(v) => update('basic', { ...basic, headline: v })}
                />
                <div className="form-grid">
                  <Field
                    name="phone"
                    label={vi ? 'Số điện thoại' : 'Phone'}
                    type="tel"
                    value={basic.phone}
                    error={error('phone')}
                    onChange={(v) => update('basic', { ...basic, phone: v || null })}
                  />
                  <Field
                    name="dateOfBirth"
                    label={vi ? 'Ngày sinh' : 'Date of birth'}
                    type="date"
                    value={basic.dateOfBirth}
                    error={error('dateOfBirth')}
                    onChange={(v) => update('basic', { ...basic, dateOfBirth: v || null })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="locationId">{t.location}</label>
                  <select
                    id="locationId"
                    aria-invalid={!!error('locationId')}
                    aria-describedby={error('locationId') ? 'locationId-error' : undefined}
                    value={basic.locationId ?? ''}
                    onChange={(e) =>
                      update('basic', { ...basic, locationId: e.target.value || null })
                    }
                  >
                    <option value="">—</option>
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                  {error('locationId') && (
                    <span className="field-error" id="locationId-error">
                      {error('locationId')}
                    </span>
                  )}
                </div>
                <div className="field">
                  <label htmlFor="about">{vi ? 'Giới thiệu bản thân' : 'About you'}</label>
                  <textarea
                    id="about"
                    aria-invalid={!!error('about')}
                    aria-describedby={error('about') ? 'about-error' : undefined}
                    value={basic.about ?? ''}
                    maxLength={3000}
                    rows={4}
                    onChange={(e) => update('basic', { ...basic, about: e.target.value })}
                  />
                  {error('about') && (
                    <span className="field-error" id="about-error">
                      {error('about')}
                    </span>
                  )}
                </div>
                <h3 className="mb-4">{vi ? 'Liên kết cá nhân' : 'Personal links'}</h3>
                {basic.links.map((link, i) => (
                  <div className="repeat-group" key={i}>
                    <Field
                      name={`links.${i}.label`}
                      label={vi ? 'Tên liên kết' : 'Link label'}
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
                <p className="text-sm mb-4">
                  {vi
                    ? 'Chọn ít nhất một kỹ năng. Tự đánh giá từ 1 (mới học) đến 5 (thành thạo).'
                    : 'Choose at least one skill. Rate yourself from 1 (beginner) to 5 (proficient).'}
                </p>
                <label className="field">
                  {vi ? 'Tìm kỹ năng' : 'Find a skill'}
                  <input
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      pagination.goToPage(1);
                    }}
                  />
                </label>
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
                      <label className="field-check mb-0">
                        <input
                          type="checkbox"
                          checked={!!selected}
                          onChange={(e) =>
                            update('skills', {
                              items: e.target.checked
                                ? [...model.skills.items, { skillId: skill.id, level: 1 }]
                                : model.skills.items.filter((x) => x.skillId !== skill.id),
                            })
                          }
                        />
                        {skill.name}
                      </label>
                      {selected && (
                        <select
                          aria-label={`${skill.name} ${vi ? 'mức độ' : 'level'}`}
                          value={selected.level}
                          onChange={(e) =>
                            update('skills', {
                              items: model.skills.items.map((x) =>
                                x.skillId === skill.id
                                  ? { ...x, level: Number(e.target.value) }
                                  : x,
                              ),
                            })
                          }
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              {n}/5
                            </option>
                          ))}
                        </select>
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
                      <label htmlFor={`items.${i}.description`}>
                        {vi ? 'Mô tả' : 'Description'}
                      </label>
                      <textarea
                        id={`items.${i}.description`}
                        maxLength={3000}
                        aria-invalid={!!error(`items.${i}.description`)}
                        aria-describedby={
                          error(`items.${i}.description`)
                            ? `items.${i}.description-error`
                            : undefined
                        }
                        rows={3}
                        value={item.description ?? ''}
                        onChange={(e) =>
                          update('projects', {
                            items: projects.map((x, n) =>
                              n === i ? { ...x, description: e.target.value } : x,
                            ),
                          })
                        }
                      />
                      {error(`items.${i}.description`) && (
                        <span className="field-error" id={`items.${i}.description-error`}>
                          {error(`items.${i}.description`)}
                        </span>
                      )}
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
            <div className="form-actions">
              <button className="btn btn-primary" disabled={pending}>
                {pending ? t.pending : t.save}
              </button>
              {steps.indexOf(step) > 0 && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStep(steps[steps.indexOf(step) - 1]);
                    setResult({});
                  }}
                >
                  {t.previous}
                </button>
              )}
              {steps.indexOf(step) < 3 && (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStep(steps[steps.indexOf(step) + 1]);
                    setResult({});
                  }}
                >
                  {t.next}
                </button>
              )}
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

const subscribe = () => () => {};
export default function ProfileEditor(props: Parameters<typeof ReadyProfileEditor>[0]) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return ready ? (
    <ReadyProfileEditor key={props.userId} {...props} />
  ) : (
    <p role="status">Đang tải / Loading…</p>
  );
}
