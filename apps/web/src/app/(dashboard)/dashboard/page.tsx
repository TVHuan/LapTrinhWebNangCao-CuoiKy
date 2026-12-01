import dynamic from 'next/dynamic';

const Statistics = dynamic(() => import('@/features/dashboard/components/statistics'), {
  loading: () => <div className="h-48 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />,
});

export default function DashboardPage() {
  return (
    <section>
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="mt-8">
        <Statistics />
      </div>
    </section>
  );
}
