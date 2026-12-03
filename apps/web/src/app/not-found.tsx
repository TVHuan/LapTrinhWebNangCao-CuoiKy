import Link from 'next/link';
export default function NotFound() {
  return (
    <main id="main-content" className="container section">
      <div className="empty-state">
        <h1>404</h1>
        <p>Không tìm thấy trang / Page not found</p>
        <Link className="btn btn-primary mt-6" href="/">
          Trang chủ / Home
        </Link>
      </div>
    </main>
  );
}
