import Link from 'next/link';

export const metadata = {
  title: 'Không có quyền truy cập / Access restricted',
  robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
  return (
    <main id="main-content" className="container section">
      <div className="empty-state">
        <span className="eyebrow">403 · ACCESS RESTRICTED</span>
        <h1 className="text-3xl">Bạn không có quyền truy cập</h1>
        <p lang="en">Your account does not have access to this page.</p>
        <p>Vui lòng dùng tài khoản có quyền phù hợp / Sign in with an authorized account.</p>
        <div className="form-actions justify-center">
          <Link href="/vi/login" className="btn btn-primary">
            Đăng nhập / Sign in
          </Link>
          <Link href="/" className="btn btn-outline">
            Trang chủ / Home
          </Link>
        </div>
      </div>
    </main>
  );
}
