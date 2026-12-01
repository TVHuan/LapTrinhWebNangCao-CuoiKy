'use client';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-5">
      <h1 className="text-2xl font-bold">Đã xảy ra lỗi</h1>

      <p className="text-sm text-slate-500">{error.message}</p>

      <button onClick={reset} className="rounded-lg bg-blue-600 px-5 py-2 text-white">
        Thử lại
      </button>
    </div>
  );
}
