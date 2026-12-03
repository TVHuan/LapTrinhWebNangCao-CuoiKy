import { describe, it, expect, afterEach } from 'vitest';
import { Profiler, type ProfilerOnRenderCallback } from 'react';
import { render, cleanup, screen } from '@testing-library/react';
import { writeFileSync } from 'node:fs';
import type { PublicJobListItem } from '@ltwnc/shared';
import { JobCard, Pagination } from '@/features/public/components';
import { job } from '../platform/fixtures';

// Fixtures belong to the test harness, never to an operational page or API response.
const jobs: PublicJobListItem[] = Array.from({ length: 240 }, (_, i) => ({
  ...job,
  id: `fixture-${i}`,
  title: `QA Frontend Intern ${i + 1}`,
  slug: `qa-frontend-${i + 1}`,
  expiresAt: '2099-01-01T00:00:00Z',
}));
function Page({ page = 1, all = false }: { page?: number; all?: boolean }) {
  const items = all ? jobs : jobs.slice((page - 1) * 12, page * 12);
  return (
    <>
      <div className="grid-jobs">
        {items.map((item) => (
          <JobCard key={item.id} job={item} locale="en" />
        ))}
      </div>
      {!all && (
        <Pagination
          locale="en"
          meta={{ page, limit: 12, total: jobs.length, totalPages: 20 }}
          base="/en/jobs"
          query={{ q: 'React', skills: ['a', 'b'], page: String(page) }}
        />
      )}
    </>
  );
}
afterEach(cleanup);
describe('public lists larger than 200 records', () => {
  it('renders only the server page while retaining the true total and repeated filters', () => {
    const { container } = render(<Page />);
    expect(container.querySelectorAll('article.job-card')).toHaveLength(12);
    expect(screen.getByText('1 / 20 · 240 results')).toBeInTheDocument();
    const next = screen.getByRole('link', { name: 'Next' });
    const query = new URL(next.getAttribute('href')!, 'http://localhost').searchParams;
    expect(query.get('page')).toBe('2');
    expect(query.get('q')).toBe('React');
    expect(query.getAll('skills')).toEqual(['a', 'b']);
    expect(screen.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument();
  });
  it('can reach the last 12 records without duplicating earlier cards or showing a next page', () => {
    const { container } = render(<Page page={20} />);
    expect(container.querySelectorAll('article.job-card')).toHaveLength(12);
    expect(screen.getByRole('link', { name: 'QA Frontend Intern 240' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'QA Frontend Intern 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Previous' })).toHaveAttribute(
      'href',
      expect.stringContaining('page=19'),
    );
  });
  it.runIf(!!process.env.FE_PROFILE_REPORT)(
    'records a controlled React Profiler comparison with the same 240-record dataset',
    () => {
      const samples: {
        strategy: string;
        actualDurationMs: number;
        renderedCards: number;
        domElements: number;
      }[] = [];
      // Warm both code paths before collecting samples. No production code is changed for the comparator.
      render(<Page all />).unmount();
      render(<Page />).unmount();
      for (let run = 0; run < 5; run++)
        for (const all of run % 2 ? [true, false] : [false, true]) {
          let duration = 0;
          const measure: ProfilerOnRenderCallback = (_id, _phase, actualDuration) => {
            duration += actualDuration;
          };
          const view = render(
            <Profiler id={all ? 'unpaginated-comparator' : 'production-page'} onRender={measure}>
              <Page all={all} />
            </Profiler>,
          );
          samples.push({
            strategy: all ? 'unpaginated-comparator' : 'production-page',
            actualDurationMs: Number(duration.toFixed(3)),
            renderedCards: view.container.querySelectorAll('article.job-card').length,
            domElements: view.container.querySelectorAll('*').length,
          });
          view.unmount();
        }
      const median = (values: number[]) =>
        [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
      const summary = ['unpaginated-comparator', 'production-page'].map((strategy) => {
        const group = samples.filter((s) => s.strategy === strategy);
        return {
          strategy,
          medianActualDurationMs: median(group.map((s) => s.actualDurationMs)),
          renderedCards: group[0].renderedCards,
          domElements: group[0].domElements,
        };
      });
      const report = {
        method:
          'React Profiler controlled comparison in Vitest/jsdom, five alternating samples after warmup',
        datasetSize: 240,
        pageSize: 12,
        summary,
        samples,
        limitations: [
          'Comparator is a deliberately unpaginated render, not a historical version of the app',
          'React test-runtime timings do not predict browser Lighthouse scores, network timing, or production Core Web Vitals',
        ],
      };
      expect(summary[1].renderedCards).toBe(12);
      expect(summary[1].domElements).toBeLessThan(summary[0].domElements);
      writeFileSync(process.env.FE_PROFILE_REPORT!, JSON.stringify(report, null, 2) + '\n');
    },
  );
});
