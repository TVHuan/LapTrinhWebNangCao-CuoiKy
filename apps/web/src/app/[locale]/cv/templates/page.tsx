import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { Role } from '@ltwnc/shared/client';
import { getHeaderUser } from '@/features/auth/header-user';
import { TemplateGalleryClient } from '@/features/cv-studio/components/template-gallery-client';
import { first, type SearchQuery } from '@/features/public/query';
import type { Locale } from '@/lib/routes';

export default async function CvTemplatesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>;
  searchParams: Promise<SearchQuery>;
}) {
  const { locale } = await params;
  const query = await searchParams;
  const user = await getHeaderUser();
  const isCandidate = user?.role === Role.CANDIDATE;
  const vi = locale === 'vi';

  return (
    <div className="container py-8">
      <nav
        aria-label="Breadcrumb"
        className="mb-4 flex items-center gap-1.5 text-xs font-medium text-[#64748b]"
      >
        <Link href={`/${locale}`} className="hover:text-emerald-700">
          {vi ? 'Trang chủ' : 'Home'}
        </Link>
        <ChevronRight size={13} />
        <Link href={`/${locale}/cv`} className="hover:text-emerald-700">
          {vi ? 'Quản lý CV' : 'CV Studio'}
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#0f172a]">
          {vi ? 'Mẫu CV theo style' : 'CV Templates'}
        </span>
      </nav>

      <header className="mb-7 rounded-2xl border border-[#dce8e3] bg-gradient-to-r from-white via-[#f3f7f4] to-white p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#0f172a] sm:text-3xl">
          {vi ? (
            <>
              Mẫu CV xin việc <span className="text-emerald-700">chuyên nghiệp</span> chuẩn 2026
            </>
          ) : (
            <>
              Professional <span className="text-emerald-700">2026 CV Templates</span>
            </>
          )}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#475569]">
          {vi
            ? 'Tuyển chọn mẫu CV tiếng Việt & tiếng Anh dễ đọc, chuẩn ATS cho sinh viên thực tập — hoặc chuyển sang chế độ Canvas tự do để kéo thả bố cục theo phong cách riêng của bạn.'
            : 'Curated bilingual, ATS-ready CV templates for student internships — or switch to Freeform Canvas mode to drag, resize, and design your own layout.'}
        </p>
      </header>

      <TemplateGalleryClient
        locale={locale}
        initialStyle={first(query.style)}
        initialMode={first(query.mode)}
        isCandidate={isCandidate}
      />
    </div>
  );
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return {
    title:
      locale === 'vi'
        ? 'Mẫu CV xin việc chuẩn 2026 | InternPath'
        : '2026 CV Templates | InternPath',
  };
}
