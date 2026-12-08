import Link from 'next/link';

export default function CvNotFound() {
  return (
    <div className="container section">
      <div className="empty-state">
        <h1>404</h1>
        <p>Không tìm thấy CV / CV not found</p>
        <Link className="btn btn-primary mt-6" href="/vi/cv">
          Quản lý CV / CV Studio
        </Link>
      </div>
    </div>
  );
}
