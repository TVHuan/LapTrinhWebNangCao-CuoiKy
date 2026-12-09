'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';

import { ErrorCode } from '@ltwnc/shared/client';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusBadge } from '@/components/ui/status-badge';
import { Pagination } from '@/components/ui/pagination';
import { Textarea } from '@/components/ui/textarea';
import { DateTimePicker } from '@/components/ui/date-time-picker';
import { Input } from '@/components/ui/input';
import { InterviewSummary } from '@/features/applications/interview-summary';
import enRecruiter from '@/messages/en/recruiter.json';
import enUi from '@/messages/en/ui.json';
import viRecruiter from '@/messages/vi/recruiter.json';
import viUi from '@/messages/vi/ui.json';

import {
  changeApplicationStatusAction,
  createApplicationNoteAction,
  getFreshCvDownloadUrlAction,
} from './actions';

import type {
  ApplicationNote,
  Paginated,
  ApplicationStatus,
  InterviewMode,
  InterviewSchedule,
  Locale,
  RecruiterApplication,
} from '@ltwnc/shared';
import type { FormEvent } from 'react';

export interface ApplicationDetailClientProps {
  locale: Locale;
  application: RecruiterApplication;
}

/** "2022-09" → "09/2022". */
function formatYearMonth(value: string): string {
  const [year, month] = value.split('-');
  return month ? `${month}/${year}` : value;
}

export function ApplicationDetailClient({ locale, application }: ApplicationDetailClientProps) {
  const router = useRouter();
  const msg = locale === 'en' ? enRecruiter : viRecruiter;
  const ui = locale === 'en' ? enUi : viUi;

  const [source, setSource] = useState(application);
  const [notes, setNotes] = useState(application.notes);
  const [notesMeta, setNotesMeta] = useState(application.notesMeta);
  const [notesBusy, setNotesBusy] = useState(false);
  if (source !== application) {
    setSource(application);
    setNotes(application.notes);
    setNotesMeta(application.notesMeta);
    setNotesBusy(false);
  }
  const notesSequence = useRef(0);
  useEffect(() => {
    notesSequence.current += 1;
    return () => {
      notesSequence.current += 1;
    };
  }, [application]);
  async function loadNotes(page: number) {
    const sequence = ++notesSequence.current;
    setNotesBusy(true);
    try {
      const res = await fetch(
        `/api/application-notes?${new URLSearchParams({ id: application.id, page: String(page) })}`,
        { cache: 'no-store', signal: AbortSignal.timeout(15000) },
      );
      if (!res.ok) throw new Error('Unable to load notes');
      const data = (await res.json()) as Paginated<ApplicationNote>;
      if (sequence !== notesSequence.current) return;
      setNotes(data.data);
      setNotesMeta(data.meta);
    } catch {
      if (sequence !== notesSequence.current) return;
      toast.error(locale === 'vi' ? 'Không tải được ghi chú.' : 'Unable to load notes.');
    } finally {
      if (sequence === notesSequence.current) setNotesBusy(false);
    }
  }
  const [pendingStatus, setPendingStatus] = useState<ApplicationStatus | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [interviewAt, setInterviewAt] = useState('');
  const [interviewMode, setInterviewMode] = useState<InterviewMode>('ONSITE');
  const [interviewLocation, setInterviewLocation] = useState('');
  const [interviewErrors, setInterviewErrors] = useState<{ at?: string; location?: string }>({});

  function resetStatusDialog() {
    setPendingStatus(null);
    setStatusNote('');
    setInterviewAt('');
    setInterviewMode('ONSITE');
    setInterviewLocation('');
    setInterviewErrors({});
  }

  /** Lịch phỏng vấn bắt buộc khi mời phỏng vấn; trả null và hiện lỗi nếu chưa hợp lệ. */
  function readInterview(): InterviewSchedule | null | false {
    if (pendingStatus !== 'INTERVIEW') return null;
    const errors: { at?: string; location?: string } = {};
    const at = interviewAt ? new Date(interviewAt) : null;
    if (!at || Number.isNaN(at.getTime())) errors.at = msg.applications.interviewAtRequired;
    else if (at.getTime() <= Date.now()) errors.at = msg.applications.interviewAtFuture;
    const location = interviewLocation.trim();
    if (location.length < 2)
      errors.location =
        interviewMode === 'ONLINE'
          ? msg.applications.interviewLinkRequired
          : msg.applications.interviewPlaceRequired;
    else if (interviewMode === 'ONLINE' && !/^https?:\/\/\S+$/i.test(location))
      errors.location = msg.applications.interviewLinkInvalid;
    setInterviewErrors(errors);
    if (errors.at || errors.location || !at) return false;
    return { at: at.toISOString(), mode: interviewMode, location };
  }

  const [internalNote, setInternalNote] = useState('');
  const [noteBusy, setNoteBusy] = useState(false);
  const [cvBusy, setCvBusy] = useState(false);

  async function handleConfirmStatus() {
    if (!pendingStatus) return;
    const interview = readInterview();
    if (interview === false) return;
    setStatusBusy(true);
    const res = await changeApplicationStatusAction(locale, application.id, {
      to: pendingStatus,
      note: statusNote.trim() || null,
      interview,
    });
    setStatusBusy(false);

    if (!res.ok) {
      if (
        // 409: someone changed the status at the same moment. INVALID_TRANSITION: the page
        // showed transitions for a status that is no longer current. Both mean stale data.
        res.error?.statusCode === 409 ||
        res.error?.code === ErrorCode.APPLICATION_STATUS_CONFLICT ||
        res.error?.code === ErrorCode.APPLICATION_INVALID_TRANSITION
      ) {
        toast.error(msg.applications.conflictError);
        resetStatusDialog();
        router.refresh();
        return;
      }
      toast.error(res.error?.message ?? 'Error');
      return;
    }

    toast.success(msg.applications.statusUpdated);
    resetStatusDialog();
  }

  async function handleAddNote(event: FormEvent) {
    event.preventDefault();
    const trimmed = internalNote.trim();
    if (!trimmed) return;
    setNoteBusy(true);
    const res = await createApplicationNoteAction(locale, application.id, { content: trimmed });
    setNoteBusy(false);
    if (!res.ok) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    setInternalNote('');
  }

  async function handleDownloadCv() {
    setCvBusy(true);
    const res = await getFreshCvDownloadUrlAction(locale, application.cv.id);
    setCvBusy(false);
    if (!res.ok || !res.data?.url) {
      toast.error(res.error?.message ?? 'Error');
      return;
    }
    window.open(res.data.url, '_blank', 'noopener,noreferrer');
  }

  const { profile } = application;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{application.candidate.name}</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {application.candidate.email} • {application.job.title}
          </p>
        </div>
        <StatusBadge
          status={application.status}
          label={msg.statuses[application.status as keyof typeof msg.statuses]}
        />
      </div>

      <p className="rounded-xl border border-[#bcd3c9] bg-[#ecf3ef] px-4 py-2.5 text-xs text-[#0f5d4e]">
        {msg.applications.snapshotNotice} (
        {new Date(application.snapshotTakenAt).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN')})
      </p>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold">CV: {application.cv.originalName}</h2>
              <Button size="sm" variant="outline" loading={cvBusy} onClick={handleDownloadCv}>
                {msg.applications.downloadCv}
              </Button>
            </div>
            {application.coverLetter && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  {msg.applications.coverLetter}
                </h3>
                <p className="mt-1 whitespace-pre-wrap text-sm">{application.coverLetter}</p>
              </div>
            )}
          </section>

          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">{msg.applications.snapshotTitle}</h2>
            {profile.basic && (
              <div className="text-sm">
                <p className="font-medium">{profile.basic.headline}</p>
                {(profile.basic.phone || profile.basic.links.length > 0) && (
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                    {profile.basic.phone && (
                      <a className="hover:underline" href={`tel:${profile.basic.phone}`}>
                        {locale === 'en' ? 'Phone' : 'SĐT'}: {profile.basic.phone}
                      </a>
                    )}
                    {profile.basic.links.map((link) => (
                      <a
                        key={link.url}
                        className="text-[#0f5d4e] hover:underline"
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                      >
                        {link.label}
                      </a>
                    ))}
                  </p>
                )}
                {profile.basic.about && (
                  <p className="mt-1 text-slate-600 dark:text-slate-400">{profile.basic.about}</p>
                )}
              </div>
            )}

            {profile.education.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  {msg.applications.education}
                </h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {profile.education.map((edu, idx) => (
                    <li key={idx} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                      <p className="font-medium">{edu.school}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {[edu.degree, edu.major].filter(Boolean).join(' · ')} (
                        {formatYearMonth(edu.startDate)} –{' '}
                        {edu.endDate
                          ? formatYearMonth(edu.endDate)
                          : locale === 'en'
                            ? 'Present'
                            : 'Hiện tại'}
                        ){edu.gpa != null && <> · GPA {edu.gpa}</>}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {profile.skills.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  {msg.applications.skills}
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  {profile.skills.map((skill) => (
                    <span
                      key={skill.skillId}
                      className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium dark:bg-slate-800"
                    >
                      {skill.name} (Lv {skill.level}/5)
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profile.projects.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase text-slate-500">
                  {msg.applications.projects}
                </h3>
                <ul className="mt-2 space-y-2 text-sm">
                  {profile.projects.map((proj, idx) => (
                    <li key={idx} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                      <p className="font-medium">{proj.name}</p>
                      {proj.description && (
                        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                          {proj.description}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">{msg.applications.timeline}</h2>
            <ul className="space-y-3">
              {application.history.map((item, idx) => (
                <li key={idx} className="border-l-2 border-[#0f5d4e] pl-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {msg.statuses[item.toStatus as keyof typeof msg.statuses]}
                    </span>
                    <time className="text-xs text-slate-500">
                      {new Date(item.changedAt).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN')}
                    </time>
                  </div>
                  {item.interview && (
                    <InterviewSummary interview={item.interview} locale={locale} />
                  )}
                  {item.note && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.note}</p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {application.allowedTransitions.length > 0 && (
            <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-base font-semibold">{msg.applications.changeStatus}</h2>
              <div className="flex flex-col gap-2">
                {application.allowedTransitions.map((nextStatus) => (
                  <Button
                    key={nextStatus}
                    variant={nextStatus === 'FAILED' ? 'danger' : 'primary'}
                    onClick={() => setPendingStatus(nextStatus)}
                  >
                    {msg.statuses[nextStatus as keyof typeof msg.statuses]}
                  </Button>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">{msg.applications.internalNotesTitle}</h2>
            <form onSubmit={handleAddNote} className="space-y-3">
              <Textarea
                rows={3}
                placeholder={msg.applications.internalNotePlaceholder}
                value={internalNote}
                onChange={(event) => setInternalNote(event.target.value)}
              />
              <Button type="submit" size="sm" loading={noteBusy}>
                {msg.applications.addNote}
              </Button>
            </form>

            <ul className="space-y-2">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex justify-between gap-2 text-slate-500">
                    <span className="font-medium">{note.author?.name ?? '—'}</span>
                    <time>
                      {new Date(note.createdAt).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN')}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{note.content}</p>
                </li>
              ))}
            </ul>
            {notesMeta && (
              <div aria-busy={notesBusy}>
                <Pagination
                  page={notesMeta.page}
                  limit={notesMeta.limit}
                  totalPages={notesMeta.totalPages}
                  onPageChange={(page) => {
                    if (!notesBusy) void loadNotes(page);
                  }}
                />
              </div>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingStatus)}
        title={msg.applications.changeStatus}
        description={pendingStatus ? msg.statuses[pendingStatus as keyof typeof msg.statuses] : ''}
        confirmLabel={ui.confirm}
        cancelLabel={ui.cancel}
        destructive={pendingStatus === 'FAILED'}
        loading={statusBusy}
        onCancel={resetStatusDialog}
        onConfirm={handleConfirmStatus}
      >
        {pendingStatus === 'INTERVIEW' && (
          <div className="mb-3 space-y-3">
            <DateTimePicker
              label={msg.applications.interviewAt}
              locale={locale}
              value={interviewAt}
              minDate={new Date()}
              error={interviewErrors.at}
              onChange={(value) => {
                setInterviewAt(value);
                setInterviewErrors((current) => ({ ...current, at: undefined }));
              }}
            />
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">
                {msg.applications.interviewMode}
              </legend>
              <div className="flex gap-2" role="radiogroup">
                {(['ONSITE', 'ONLINE'] as const).map((mode) => (
                  <label
                    key={mode}
                    className="flex flex-1 cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm has-[:checked]:border-[var(--primary)] has-[:checked]:bg-[color-mix(in_oklab,var(--primary)_8%,transparent)]"
                  >
                    <input
                      type="radio"
                      name="interviewMode"
                      value={mode}
                      checked={interviewMode === mode}
                      onChange={() => {
                        setInterviewMode(mode);
                        setInterviewErrors((current) => ({ ...current, location: undefined }));
                      }}
                    />
                    {mode === 'ONSITE'
                      ? msg.applications.interviewOnsite
                      : msg.applications.interviewOnline}
                  </label>
                ))}
              </div>
            </fieldset>
            <Input
              label={
                interviewMode === 'ONLINE'
                  ? msg.applications.interviewLink
                  : msg.applications.interviewPlace
              }
              placeholder={
                interviewMode === 'ONLINE'
                  ? 'https://meet.google.com/abc-defg-hij'
                  : msg.applications.interviewPlacePlaceholder
              }
              value={interviewLocation}
              maxLength={300}
              error={interviewErrors.location}
              onChange={(event) => {
                setInterviewLocation(event.target.value);
                setInterviewErrors((current) => ({ ...current, location: undefined }));
              }}
            />
          </div>
        )}
        <Textarea
          label={msg.applications.candidateNoteLabel}
          rows={3}
          value={statusNote}
          onChange={(event) => setStatusNote(event.target.value)}
        />
      </ConfirmDialog>
    </div>
  );
}
