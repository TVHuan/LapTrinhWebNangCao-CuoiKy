import Link from 'next/link';

export default function BackofficeNotFound() {
  return (
    <div className="mx-auto max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
      <h2 className="text-lg font-semibold">404 — Not Found</h2>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        The requested backoffice resource could not be found.
      </p>
      <Link href="/" className="inline-block text-sm font-medium text-blue-600 hover:underline">
        Go home
      </Link>
    </div>
  );
}
