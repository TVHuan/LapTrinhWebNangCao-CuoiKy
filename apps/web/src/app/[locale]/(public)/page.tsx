import '@/features/public/home-hero.css';
import Link from 'next/link';
import { Reveal, RevealGroup, RevealItem } from '@/components/motion/reveal';
import { ArrowRight, Search, ArrowUpRight, Check } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { FormSubmitButton } from '@/components/ui/form-submit-button';
import type { PublicJobListItem, PublicCompanyListItem } from '@ltwnc/shared';
import { apiPage } from '@/lib/api/server';
import { getMeta } from '@/lib/api/meta';
import { JobCard, CompanyCard, EmptyState, DataError } from '@/features/public/components';
import { dictionary } from '@/i18n/config';
import type { Locale } from '@/lib/routes';
export const revalidate = 300;
export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const vi = locale === 'vi',
    t = dictionary(locale);
  const [jobs, companies, meta] = await Promise.allSettled([
    apiPage<PublicJobListItem>('/jobs?limit=6', { locale, revalidate: 300, tags: ['jobs:list'] }),
    apiPage<PublicCompanyListItem>('/companies?limit=4', {
      locale,
      revalidate: 300,
      tags: ['companies:list'],
    }),
    getMeta(locale, ['skills']),
  ]);
  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow">
              {vi ? 'KHỞI ĐẦU NHỎ · TƯƠNG LAI LỚN' : 'SMALL BEGINNINGS · BIG POSSIBILITIES'}
            </span>
            <h1>
              {vi ? (
                <>
                  Cơ hội đầu tiên.
                  <br />
                  <em>Tương lai của bạn.</em>
                </>
              ) : (
                <>
                  Your first opportunity.
                  <br />
                  <em>Your next chapter.</em>
                </>
              )}
            </h1>
            <p>
              {vi
                ? 'Khám phá việc thực tập phù hợp với kỹ năng, kết nối cùng doanh nghiệp và bắt đầu hành trình sự nghiệp theo cách của bạn.'
                : 'Discover internships that match your skills, connect with employers, and take the first step toward a career that feels like you.'}
            </p>
            <form action={`/${locale}/jobs`} className="search-bar">
              <Search size={21} aria-hidden="true" />
              <label className="sr-only" htmlFor="home-search">
                {t.keyword}
              </label>
              <Input id="home-search" name="q" placeholder={t.keyword} maxLength={100} />
              <FormSubmitButton
                className="btn btn-primary"
                pendingLabel={vi ? 'Đang tìm...' : 'Searching...'}
              >
                {t.search}
                <ArrowRight size={17} />
              </FormSubmitButton>
            </form>
            <div className="search-hint">
              <span>{vi ? 'Khám phá kỹ năng:' : 'Explore skills:'}</span>
              {meta.status === 'fulfilled' ? (
                meta.value.skills.slice(0, 4).map((s) => (
                  <Link href={`/${locale}/jobs?skills=${s.id}`} key={s.id}>
                    {s.name}
                  </Link>
                ))
              ) : (
                <Link href={`/${locale}/jobs`}>
                  {vi ? 'Tất cả cơ hội thực tập' : 'All internships'}
                </Link>
              )}
            </div>
          </div>
          <Reveal className="hero-art" delay={0.1}>
            <div className="path-card" aria-hidden="true">
              <div className="art-head">
                {vi ? 'CHƯƠNG MỚI CỦA BẠN' : 'YOUR NEXT CHAPTER'}
                <span>{vi ? 'BẮT ĐẦU ↗' : 'START HERE ↗'}</span>
              </div>
              <div className="art-title">
                {vi ? (
                  <>
                    Một bước mới.
                    <br />
                    Nhiều khả năng.
                  </>
                ) : (
                  <>
                    A fresh start.
                    <br />
                    More possibilities.
                  </>
                )}
              </div>
              {(vi
                ? [
                    'Khám phá điều bạn yêu thích',
                    'Thể hiện thế mạnh của bạn',
                    'Kết nối với cơ hội phù hợp',
                  ]
                : [
                    'Discover what inspires you',
                    'Show what makes you, you',
                    'Connect with the right opportunity',
                  ]
              ).map((x, i) => (
                <div className="art-step" key={x}>
                  <b>{i === 2 ? <Check size={14} /> : `0${i + 1}`}</b>
                  {x}
                </div>
              ))}
              <div className="art-line">
                {vi ? 'HÀNH TRÌNH CỦA BẠN BẮT ĐẦU TỪ ĐÂY' : 'YOUR JOURNEY STARTS HERE'}
              </div>
            </div>
            <div className="hero-profile-cta">
              <div className="floating-note">
                {vi ? 'Sẵn sàng cho bước tiếp theo?' : 'Ready for your next step?'}
              </div>
              <Link className="btn" href={`/${locale}/register/candidate`}>
                {vi ? 'Tạo hồ sơ miễn phí' : 'Create your profile'}
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <div className="section-top">
            <div>
              <span className="eyebrow">{vi ? 'CƠ HỘI DÀNH CHO BẠN' : 'FIND YOUR NEXT STEP'}</span>
              <h2>{vi ? 'Việc thực tập mới nhất' : 'Fresh opportunities'}</h2>
              <p>
                {vi
                  ? 'Tìm điểm khởi đầu phù hợp cho hành trình của bạn.'
                  : 'A great place to begin your professional journey.'}
              </p>
            </div>
            <Link className="text-link" href={`/${locale}/jobs`}>
              {vi ? 'Xem tất cả' : 'View all'}
              <ArrowRight size={17} />
            </Link>
          </div>
          <RevealGroup className="grid-jobs">
            {jobs.status === 'rejected' ? (
              <DataError locale={locale} />
            ) : jobs.value.data.length ? (
              jobs.value.data.map((job) => (
                <RevealItem className="reveal-item" key={job.id}>
                  <JobCard job={job} locale={locale} />
                </RevealItem>
              ))
            ) : (
              <EmptyState locale={locale} />
            )}
          </RevealGroup>
        </div>
      </section>
      <section className="section soft-section">
        <div className="container">
          <div className="section-top">
            <div>
              <h2>{vi ? 'Gặp gỡ nơi bạn sẽ phát triển' : 'Meet your next workplace'}</h2>
              <p>
                {vi
                  ? 'Khám phá doanh nghiệp và những cơ hội đang chờ bạn.'
                  : 'Discover the teams helping shape tomorrow.'}
              </p>
            </div>
            <Link className="text-link" href={`/${locale}/companies`}>
              {vi ? 'Khám phá' : 'Explore'}
              <ArrowRight size={17} />
            </Link>
          </div>
          <RevealGroup className="company-grid">
            {companies.status === 'rejected' ? (
              <DataError locale={locale} />
            ) : companies.value.data.length ? (
              companies.value.data.map((company) => (
                <RevealItem className="reveal-item" key={company.id}>
                  <CompanyCard company={company} locale={locale} />
                </RevealItem>
              ))
            ) : (
              <EmptyState locale={locale} />
            )}
          </RevealGroup>
        </div>
      </section>
    </>
  );
}
