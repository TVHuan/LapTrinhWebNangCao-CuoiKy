import Link from 'next/link';

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-bold">Bạn không có quyền truy cập</h1>
      <p>Vui lòng đăng nhập bằng tài khoản có quyền phù hợp.</p>
      <Link href="/login" className="text-blue-600 underline">
        Đăng nhập
      </Link>
      <Link href="/">Về trang chủ</Link>
    </main>
  );
}
