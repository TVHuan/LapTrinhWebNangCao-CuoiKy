'use client';
import { useEffect, useState, useCallback } from 'react';
import type { JobContext } from './job-context';
import { fetchJobContext } from './job-context-client';
import Link from 'next/link';
import type { PublicJobDetail } from '@ltwnc/shared';
import { ActionForm } from './action-form';
import type { Locale } from '@/lib/routes';
import { dictionary } from '@/i18n/config';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
export function JobActions({
  job,
  locale,
}: {
  job: Pick<PublicJobDetail, 'id' | 'slug' | 'skills' | 'isAcceptingApplications'>;
  locale: Locale;
}) {
  const [context, setContext] = useState<JobContext | null>(null),
    t = dictionary(locale),
    vi = locale === 'vi';
  useEffect(() => {
    let active = true;
    fetchJobContext(locale, job.slug)
      .then((value) => {
        if (active) setContext(value);
      })
      .catch(() => {
        if (active)
          setContext({
            error: vi
              ? 'Không tải được trạng thái ứng tuyển. Vui lòng tải lại trang.'
              : 'Unable to load your application status. Please reload.',
          });
      });
    return () => {
      active = false;
    };
  }, [locale, job.slug, vi]);
  const reload = useCallback(() => {
    void fetchJobContext(locale, job.slug)
      .then(setContext)
      .catch(() => {
        setContext({
          error: vi
            ? 'Không tải được trạng thái mới. Vui lòng tải lại trang.'
            : 'Unable to refresh your application status. Please reload.',
        });
      });
  }, [locale, job.slug, vi]);
  if (!job.isAcceptingApplications || context?.isAcceptingApplications === false)
    return (
      <p className="notice mt-5">
        {vi
          ? 'Tin đã ngừng nhận đơn ứng tuyển.'
          : 'This opportunity is no longer accepting applications.'}
      </p>
    );
  if (!context)
    return (
      <p role="status" className="mt-5">
        {t.pending}
      </p>
    );
  if (context.error)
    return (
      <p role="alert" className="notice mt-5">
        {context.error}
      </p>
    );
  if (!context.role)
    return (
      <Link
        className="btn btn-primary"
        href={`/${locale}/login?returnTo=${encodeURIComponent(`/${locale}/jobs/${job.slug}`)}`}
      >
        {t.apply}
      </Link>
    );
  if (context.role !== 'CANDIDATE')
    return (
      <p className="notice mt-5">
        {vi
          ? 'Đăng nhập bằng tài khoản ứng viên để ứng tuyển.'
          : 'Sign in with a candidate account to apply.'}
      </p>
    );
  const personal = context,
    cvs = context.cvs ?? [];
  return (
    <div className="mt-5">
      {typeof personal.matchScore === 'number' && (
        <section className="job-match" aria-label={vi ? 'Độ khớp kỹ năng' : 'Skill match'}>
          <div className="job-match-heading">
            <strong>{personal.matchScore}%</strong>
            <span>{vi ? 'khớp kỹ năng' : 'skill match'}</span>
          </div>
          <p>
            {vi
              ? 'Dựa trên kỹ năng đã lưu trong hồ sơ.'
              : 'Based on the skills saved in your profile.'}
          </p>
          {personal.matchedSkillIds?.length ? (
            <ul className="job-matched-skills">
              {job.skills
                .filter((skill) => personal.matchedSkillIds?.includes(skill.id))
                .map((skill) => (
                  <li key={skill.id}>{skill.name}</li>
                ))}
            </ul>
          ) : (
            <Link className="text-link mt-2" href={`/${locale}/candidate/profile?step=skills`}>
              {vi ? 'Bổ sung kỹ năng' : 'Update skills'} →
            </Link>
          )}
        </section>
      )}
      <ActionForm
        locale={locale}
        onSuccess={reload}
        operation={personal.isSaved ? 'unsave' : 'save'}
        id={job.id}
        label={personal.isSaved ? t.unsave : t.saveJob}
      />
      {personal.hasApplied ? (
        <p className="feedback mt-4">
          {vi ? 'Bạn đã ứng tuyển vào vị trí này.' : 'You have already applied to this position.'}{' '}
          <Link href={`/${locale}/candidate/applications`}>{t.applications} →</Link>
        </p>
      ) : !context.canApply ? (
        <Link
          className="btn btn-primary"
          href={`/${locale}/candidate/profile?step=${context.missingStep ?? 'basic'}&returnTo=${encodeURIComponent(`/${locale}/jobs/${job.slug}`)}`}
        >
          {vi ? 'Hoàn thiện hồ sơ để ứng tuyển' : 'Complete your profile to apply'}
        </Link>
      ) : !cvs.length ? (
        <Link className="btn btn-primary" href={`/${locale}/candidate/cvs`}>
          {t.upload}
        </Link>
      ) : (
        <div className="mt-6">
          <h3 className="mb-4">{t.apply}</h3>
          <ActionForm
            locale={locale}
            operation="apply"
            id={job.id}
            label={t.apply}
            variant="btn-primary"
            profileReturnTo={`/${locale}/jobs/${job.slug}`}
            confirm={
              vi
                ? 'Gửi hồ sơ và CV đã chọn đến nhà tuyển dụng? Hồ sơ tại thời điểm nộp sẽ được lưu cùng đơn.'
                : 'Send your profile and selected CV to the employer? A snapshot of your profile will be saved with this application.'
            }
          >
            <div className="field">
              <Select
                name="cvFileId"
                label={t.cv}
                required
                defaultValue={cvs.find((c) => c.isDefault)?.id ?? cvs[0].id}
                options={cvs.map((cv) => ({
                  value: cv.id,
                  label: `${cv.originalName}${cv.isDefault ? ' ★' : ''}`,
                }))}
              />
            </div>
            <div className="field">
              <Textarea
                name="coverLetter"
                label={t.cover}
                maxLength={3000}
                rows={5}
                placeholder={
                  vi ? 'Giới thiệu ngắn về bạn…' : 'Tell the team a little about yourself…'
                }
                hint={`${t.optional} · 3.000 ${vi ? 'ký tự' : 'characters'}`}
              />
            </div>
          </ActionForm>
        </div>
      )}
    </div>
  );
}
