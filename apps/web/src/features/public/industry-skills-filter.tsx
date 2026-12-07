'use client';

import { useState } from 'react';
import type { IndustryItem, Locale, SkillItem } from '@ltwnc/shared';
import { Select } from '@/components/ui/select';
import { MultiSelect } from '@/components/ui/multi-select';

export function IndustrySkillsFilter({
  locale,
  industries,
  skills,
  initialIndustry = '',
  initialSkills = [],
}: {
  locale: Locale;
  industries: IndustryItem[];
  skills: SkillItem[];
  initialIndustry?: string;
  initialSkills?: string[];
}) {
  const vi = locale === 'vi';
  const [industryId, setIndustryId] = useState(initialIndustry);
  const [selected, setSelected] = useState(
    initialSkills.filter(
      (id) =>
        !initialIndustry ||
        skills.some((skill) => skill.id === id && skill.industryId === initialIndustry),
    ),
  );
  const visibleSkills = industryId
    ? skills.filter((skill) => skill.industryId === industryId)
    : skills;
  return (
    <>
      <Select
        name="industryId"
        label={vi ? 'Lĩnh vực' : 'Industry'}
        placeholder={vi ? 'Tất cả lĩnh vực' : 'All industries'}
        searchPlaceholder={vi ? 'Tìm lĩnh vực...' : 'Search industries...'}
        value={industryId}
        options={industries.map((item) => ({ value: item.id, label: item.name }))}
        onValueChange={(value) => {
          setIndustryId(value);
          setSelected((current) =>
            current.filter(
              (id) =>
                !value || skills.some((skill) => skill.id === id && skill.industryId === value),
            ),
          );
        }}
      />
      <MultiSelect
        name="skills"
        label={vi ? 'Kỹ năng' : 'Skills'}
        placeholder={vi ? 'Chọn kỹ năng' : 'Choose skills'}
        searchPlaceholder={vi ? 'Tìm kỹ năng...' : 'Search skills...'}
        emptyLabel={vi ? 'Lĩnh vực này chưa có kỹ năng' : 'No skills in this industry'}
        clearLabel={vi ? 'Xóa chọn' : 'Clear'}
        values={selected}
        onValuesChange={setSelected}
        options={visibleSkills.map((item) => ({ value: item.id, label: item.name }))}
        hint={
          vi
            ? 'Kỹ năng được lọc theo lĩnh vực. Kết quả khớp ít nhất một kỹ năng đã chọn.'
            : 'Skills follow the selected industry. Results match at least one selected skill.'
        }
      />
    </>
  );
}
