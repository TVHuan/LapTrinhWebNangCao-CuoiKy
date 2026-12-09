import { NotFoundView } from '@/components/feedback/not-found-view';

export const metadata = { title: '404', robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <main id="main-content">
      <NotFoundView />
    </main>
  );
}
