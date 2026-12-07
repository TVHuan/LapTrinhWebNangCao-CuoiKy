import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { IndustrySkillsFilter } from '@/features/public/industry-skills-filter';

describe('IndustrySkillsFilter', () => {
  it('switches skills immediately and removes selections outside the new industry', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <IndustrySkillsFilter
        locale="vi"
        industries={[
          { id: 'it', slug: 'it', name: 'Công nghệ' },
          { id: 'marketing', slug: 'marketing', name: 'Marketing' },
        ]}
        skills={[
          { id: 'react', slug: 'react', name: 'React', industryId: 'it' },
          { id: 'seo', slug: 'seo', name: 'SEO', industryId: 'marketing' },
        ]}
        initialIndustry="it"
        initialSkills={['react']}
      />,
    );
    expect(container.querySelector('input[name="skills"]')).toHaveValue('react');
    await user.click(screen.getByRole('combobox', { name: 'Lĩnh vực' }));
    await user.click(screen.getByRole('option', { name: 'Marketing' }));
    expect(container.querySelector('input[name="industryId"]')).toHaveValue('marketing');
    expect(container.querySelector('input[name="skills"]')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Kỹ năng' }));
    expect(screen.getByText('SEO')).toBeVisible();
    expect(screen.queryByText('React')).not.toBeInTheDocument();
  });
});
