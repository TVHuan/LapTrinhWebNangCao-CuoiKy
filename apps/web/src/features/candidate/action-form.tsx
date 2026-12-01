'use client';
import { useActionState, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { candidateAction, type CandidateOperation, type MutationState } from './actions';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
import { validateCv } from './validation';
export function ActionForm({
  locale,
  operation,
  id = '',
  label,
  children,
  confirm,
  variant = 'btn-outline',
  disabled = false,
  onSuccess,
  profileReturnTo,
}: {
  locale: Locale;
  operation: CandidateOperation;
  id?: string;
  label: string;
  children?: React.ReactNode;
  confirm?: string;
  variant?: string;
  disabled?: boolean;
  onSuccess?: () => void;
  profileReturnTo?: string;
}) {
  const [clientError, setClientError] = useState('');
  const allowReset = useRef(false);
  const [state, action, pending] = useActionState<MutationState, FormData>(
      async (previous, data) => {
        allowReset.current = false;
        const result = await candidateAction(locale, operation, id, previous, data);
        allowReset.current = !!(result.success || result.applicationId);
        return result;
      },
      {},
    ),
    dialog = useRef<HTMLDialogElement>(null),
    form = useRef<HTMLFormElement>(null),
    button = useRef<HTMLButtonElement>(null),
    confirmed = useRef(false),
    router = useRouter(),
    t = dictionary(locale);
  useEffect(() => {
    if (state.applicationId)
      router.push(`/${locale}/candidate/applications/${state.applicationId}`);
    else if (state.success) {
      router.refresh();
      onSuccess?.();
    }
    if (state.url) window.location.assign(state.url);
  }, [state, router, locale, onSuccess]);
  useEffect(() => {
    if (state.error && !pending)
      form.current?.querySelector<HTMLElement>('[role="alert"]')?.focus();
  }, [state, pending]);
  return (
    <>
      <form
        ref={form}
        action={action}
        onReset={(event) => {
          if (!allowReset.current) event.preventDefault();
        }}
        onSubmit={(event) => {
          if (operation === 'cv-upload') {
            const input = form.current?.querySelector<HTMLInputElement>('input[type="file"]');
            const file = input?.files?.[0];
            const error = file ? validateCv(file, locale) : null;
            if (error) {
              event.preventDefault();
              setClientError(error);
              input?.focus();
              return;
            }
            setClientError('');
          }
          if (confirm && !confirmed.current) {
            event.preventDefault();
            dialog.current?.showModal();
          }
          confirmed.current = false;
        }}
      >
        {clientError && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {clientError}
          </div>
        )}
        {state.error && (
          <div className="feedback error" role="alert" tabIndex={-1}>
            {state.error}
            {state.profileIncomplete && (
              <Link
                className="text-link block"
                href={`/${locale}/candidate/profile?step=${state.missingStep ?? 'basic'}${profileReturnTo ? `&returnTo=${encodeURIComponent(profileReturnTo)}` : ''}`}
              >
                {t.profile} →
              </Link>
            )}
          </div>
        )}
        {state.success && (
          <p className="feedback" role="status">
            {state.success}
          </p>
        )}
        <fieldset className="profile-fields" disabled={pending} aria-busy={pending}>
          {children}
          <button
            ref={button}
            className={`btn ${variant}`}
            disabled={pending || disabled}
            aria-busy={pending}
          >
            {pending ? t.pending : label}
          </button>
        </fieldset>
      </form>
      {confirm && (
        <dialog
          ref={dialog}
          className="confirm-dialog"
          aria-labelledby={`confirm-${operation}-${id}`}
          onClose={() => button.current?.focus()}
        >
          <h2 id={`confirm-${operation}-${id}`}>{label}</h2>
          <p>{confirm}</p>
          <div className="form-actions">
            <button
              className="btn btn-outline"
              type="button"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              {t.cancel}
            </button>
            <button
              className={`btn ${operation === 'apply' ? 'btn-primary' : 'btn-danger'}`}
              type="button"
              onClick={() => {
                confirmed.current = true;
                dialog.current?.close();
                form.current?.requestSubmit();
              }}
            >
              {t.confirm}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
