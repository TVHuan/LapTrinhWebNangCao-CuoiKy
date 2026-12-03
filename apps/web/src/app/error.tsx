'use client';
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="container section">
      <div className="empty-state">
        <h1>Đã xảy ra lỗi / Something went wrong</h1>
        <p>Vui lòng thử lại / Please try again.</p>
        <button className="btn btn-primary mt-6" onClick={reset}>
          Thử lại / Try again
        </button>
      </div>
    </main>
  );
}
