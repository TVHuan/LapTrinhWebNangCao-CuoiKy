'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Palette,
  PenTool,
  Plus,
  RefreshCw,
  Trash2,
  Type,
} from 'lucide-react';
import {
  CvDocumentMode,
  type CvSectionKey,
  type CvStructuredContent,
  type CvTheme,
  type Locale,
} from '@ltwnc/shared/client';
import { CV_COLOR_PRESETS, CV_TEMPLATES } from '../templates';

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function TemplateEditorPanel({
  locale,
  templateKey,
  theme,
  content,
  syncingProfile,
  onChangeTemplate,
  onChangeTheme,
  onChangeContent,
  onSyncProfile,
  onConvertToCanvas,
}: {
  locale: Locale;
  templateKey: string;
  theme: CvTheme;
  content: CvStructuredContent;
  syncingProfile: boolean;
  onChangeTemplate: (key: string) => void;
  onChangeTheme: (theme: CvTheme) => void;
  onChangeContent: (content: CvStructuredContent) => void;
  onSyncProfile: () => void;
  onConvertToCanvas: () => void;
}) {
  const vi = locale === 'vi';
  const [tab, setTab] = useState<'content' | 'design'>('content');

  const sectionNames: Record<CvSectionKey, string> = {
    summary: vi ? 'Mục tiêu nghề nghiệp' : 'Career Objective',
    education: vi ? 'Học vấn' : 'Education',
    experience: vi ? 'Kinh nghiệm làm việc' : 'Experience',
    projects: vi ? 'Dự án nổi bật' : 'Projects',
    skills: vi ? 'Kỹ năng' : 'Skills',
    activities: vi ? 'Hoạt động' : 'Activities',
    certificates: vi ? 'Chứng chỉ' : 'Certificates',
  };

  const moveSection = (index: number, dir: -1 | 1) => {
    const next = [...content.sectionOrder];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    const item = next[index]!;
    next[index] = next[target]!;
    next[target] = item;
    onChangeContent({ ...content, sectionOrder: next });
  };

  const toggleSection = (key: CvSectionKey) => {
    const hidden = content.hiddenSections.includes(key)
      ? content.hiddenSections.filter((s) => s !== key)
      : [...content.hiddenSections, key];
    onChangeContent({ ...content, hiddenSections: hidden });
  };

  const updatePersonal = (field: keyof CvStructuredContent['personal'], value: string) => {
    onChangeContent({
      ...content,
      personal: { ...content.personal, [field]: value },
    });
  };

  return (
    <div className="flex h-full flex-col bg-white">
      <div className="grid grid-cols-2 border-b border-[#e2e8f0] p-2">
        <button
          type="button"
          onClick={() => setTab('content')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            tab === 'content'
              ? 'bg-emerald-50 text-emerald-800'
              : 'text-[#64748b] hover:text-[#0f172a]'
          }`}
        >
          <Type size={14} />
          {vi ? 'Nội dung CV' : 'Content'}
        </button>
        <button
          type="button"
          onClick={() => setTab('design')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
            tab === 'design'
              ? 'bg-emerald-50 text-emerald-800'
              : 'text-[#64748b] hover:text-[#0f172a]'
          }`}
        >
          <Palette size={14} />
          {vi ? 'Mẫu & Giao diện' : 'Design'}
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {tab === 'design' ? (
          <>
            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#64748b]">
                {vi ? 'Chọn mẫu CV' : 'Select template'}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {CV_TEMPLATES.filter((t) => t.mode === CvDocumentMode.TEMPLATE).map((tpl) => {
                  const active = tpl.key === templateKey;
                  return (
                    <button
                      key={tpl.key}
                      type="button"
                      onClick={() => onChangeTemplate(tpl.key)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        active
                          ? 'border-emerald-700 bg-emerald-50/70 ring-1 ring-emerald-700'
                          : 'border-[#e2e8f0] bg-white hover:border-emerald-300'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ background: tpl.defaultTheme.primaryColor }}
                        />
                        <span className="truncate text-xs font-bold text-[#0f172a]">
                          {tpl.name[locale]}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#64748b]">
                {vi ? 'Màu chủ đạo' : 'Primary color'}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {CV_COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={color}
                    onClick={() => onChangeTheme({ ...theme, primaryColor: color })}
                    className={`h-7 w-7 rounded-full border-2 transition-transform ${
                      theme.primaryColor.toLowerCase() === color.toLowerCase()
                        ? 'scale-110 border-[#0f172a]'
                        : 'border-white shadow'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
                <input
                  type="color"
                  aria-label={vi ? 'Màu tùy chỉnh' : 'Custom color'}
                  value={theme.primaryColor}
                  onChange={(e) => onChangeTheme({ ...theme, primaryColor: e.target.value })}
                  className="h-7 w-7 cursor-pointer rounded-full border border-[#cbd5e1] bg-transparent p-0"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-[#334155]">
                {vi ? 'Phông chữ' : 'Font family'}
                <select
                  value={theme.fontFamily}
                  onChange={(e) =>
                    onChangeTheme({
                      ...theme,
                      fontFamily: e.target.value as CvTheme['fontFamily'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="sans">Sans (Hiện đại)</option>
                  <option value="serif">Serif (Harvard)</option>
                  <option value="mono">Mono (Tech)</option>
                </select>
              </label>

              <label className="block text-xs font-semibold text-[#334155]">
                {vi ? 'Cỡ chữ' : 'Font size'}
                <select
                  value={theme.fontSize}
                  onChange={(e) =>
                    onChangeTheme({
                      ...theme,
                      fontSize: e.target.value as CvTheme['fontSize'],
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-2 text-xs"
                >
                  <option value="sm">{vi ? 'Nhỏ gọn' : 'Compact'}</option>
                  <option value="md">{vi ? 'Tiêu chuẩn' : 'Standard'}</option>
                  <option value="lg">{vi ? 'Thoáng lớn' : 'Large'}</option>
                </select>
              </label>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#334155]">
                <span>{vi ? 'Giãn dòng' : 'Line height'}</span>
                <span>{theme.lineHeight.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={1.15}
                max={1.85}
                step={0.05}
                value={theme.lineHeight}
                onChange={(e) => onChangeTheme({ ...theme, lineHeight: Number(e.target.value) })}
                className="w-full accent-emerald-700"
              />
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#64748b]">
                {vi ? 'Bố cục & Thứ tự mục' : 'Section order & visibility'}
              </h3>
              <div className="space-y-1.5">
                {content.sectionOrder.map((key, idx) => {
                  const isHidden = content.hiddenSections.includes(key);
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded-lg border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 text-xs"
                    >
                      <span
                        className={`font-semibold ${isHidden ? 'text-[#94a3b8] line-through' : 'text-[#0f172a]'}`}
                      >
                        {sectionNames[key]}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveSection(idx, -1)}
                          disabled={idx === 0}
                          aria-label="Move up"
                          className="rounded p-1 text-[#475569] hover:bg-white disabled:opacity-30"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSection(idx, 1)}
                          disabled={idx === content.sectionOrder.length - 1}
                          aria-label="Move down"
                          className="rounded p-1 text-[#475569] hover:bg-white disabled:opacity-30"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleSection(key)}
                          aria-label="Toggle visibility"
                          className="rounded p-1 text-[#475569] hover:bg-white"
                        >
                          {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <p className="text-xs font-semibold text-emerald-900">
                {vi
                  ? 'Muốn tự do kéo thả từng khối như Canva?'
                  : 'Want freeform Canva-style positioning?'}
              </p>
              <button
                type="button"
                onClick={onConvertToCanvas}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
              >
                <PenTool size={13} />
                {vi ? 'Chuyển sang chế độ Canvas tự do' : 'Switch to Freeform Canvas'}
              </button>
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={syncingProfile}
              onClick={onSyncProfile}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800 transition-colors hover:bg-emerald-100 disabled:opacity-60"
            >
              <RefreshCw size={14} className={syncingProfile ? 'animate-spin' : ''} />
              {syncingProfile
                ? vi
                  ? 'Đang đồng bộ hồ sơ...'
                  : 'Syncing profile...'
                : vi
                  ? 'Điền nhanh từ Hồ sơ của tôi'
                  : 'Auto-fill from My Profile'}
            </button>

            {/* Personal Info */}
            <details open className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                {vi ? 'Thông tin cá nhân' : 'Personal Info'}
              </summary>
              <div className="mt-3 space-y-2.5">
                {[
                  ['fullName', vi ? 'Họ và tên' : 'Full name'],
                  ['roleTitle', vi ? 'Vị trí ứng tuyển' : 'Target role'],
                  ['email', 'Email'],
                  ['phone', vi ? 'Số điện thoại' : 'Phone'],
                  ['location', vi ? 'Địa chỉ' : 'Location'],
                  ['website', 'Website / GitHub / LinkedIn'],
                  ['dob', vi ? 'Ngày sinh' : 'Date of birth'],
                ].map(([field, label]) => (
                  <label key={field} className="block text-[11px] font-semibold text-[#475569]">
                    {label}
                    <input
                      type="text"
                      value={content.personal[field as keyof CvStructuredContent['personal']]}
                      onChange={(e) =>
                        updatePersonal(
                          field as keyof CvStructuredContent['personal'],
                          e.target.value,
                        )
                      }
                      className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs text-[#0f172a]"
                    />
                  </label>
                ))}
                <label className="block text-[11px] font-semibold text-[#475569]">
                  {vi ? 'Mục tiêu nghề nghiệp' : 'Summary'}
                  <textarea
                    rows={3}
                    value={content.personal.summary}
                    onChange={(e) => updatePersonal('summary', e.target.value)}
                    className="mt-1 w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs text-[#0f172a]"
                  />
                </label>
              </div>
            </details>

            {/* Education */}
            <details className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                {vi ? 'Học vấn' : 'Education'} ({content.education.length})
              </summary>
              <div className="mt-3 space-y-3">
                {content.education.map((edu, idx) => (
                  <div
                    key={edu.id}
                    className="space-y-2 rounded-lg border border-[#e2e8f0] bg-white p-2.5"
                  >
                    <div className="flex justify-between">
                      <span className="text-[11px] font-bold text-emerald-700">#{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeContent({
                            ...content,
                            education: content.education.filter((x) => x.id !== edu.id),
                          })
                        }
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      placeholder={vi ? 'Trường học' : 'School'}
                      value={edu.school}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          education: content.education.map((x) =>
                            x.id === edu.id ? { ...x, school: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                    <input
                      placeholder={vi ? 'Chuyên ngành' : 'Major'}
                      value={edu.major}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          education: content.education.map((x) =>
                            x.id === edu.id ? { ...x, major: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder={vi ? 'Thời gian' : 'Period'}
                        value={edu.period}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            education: content.education.map((x) =>
                              x.id === edu.id ? { ...x, period: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                      <input
                        placeholder="GPA"
                        value={edu.gpa}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            education: content.education.map((x) =>
                              x.id === edu.id ? { ...x, gpa: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder={vi ? 'Thành tích / Ghi chú' : 'Details'}
                      value={edu.details}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          education: content.education.map((x) =>
                            x.id === edu.id ? { ...x, details: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onChangeContent({
                      ...content,
                      education: [
                        ...content.education,
                        { id: uid('edu'), school: '', major: '', period: '', gpa: '', details: '' },
                      ],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus size={13} />
                  {vi ? 'Thêm học vấn' : 'Add education'}
                </button>
              </div>
            </details>

            {/* Experience */}
            <details className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                {vi ? 'Kinh nghiệm làm việc' : 'Experience'} ({content.experience.length})
              </summary>
              <div className="mt-3 space-y-3">
                {content.experience.map((exp, idx) => (
                  <div
                    key={exp.id}
                    className="space-y-2 rounded-lg border border-[#e2e8f0] bg-white p-2.5"
                  >
                    <div className="flex justify-between">
                      <span className="text-[11px] font-bold text-emerald-700">#{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeContent({
                            ...content,
                            experience: content.experience.filter((x) => x.id !== exp.id),
                          })
                        }
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      placeholder={vi ? 'Vị trí' : 'Position'}
                      value={exp.position}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          experience: content.experience.map((x) =>
                            x.id === exp.id ? { ...x, position: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder={vi ? 'Công ty' : 'Company'}
                        value={exp.company}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            experience: content.experience.map((x) =>
                              x.id === exp.id ? { ...x, company: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                      <input
                        placeholder={vi ? 'Thời gian' : 'Period'}
                        value={exp.period}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            experience: content.experience.map((x) =>
                              x.id === exp.id ? { ...x, period: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                    </div>
                    <textarea
                      rows={3}
                      placeholder={vi ? 'Mô tả công việc & kết quả' : 'Responsibilities & impact'}
                      value={exp.description}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          experience: content.experience.map((x) =>
                            x.id === exp.id ? { ...x, description: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onChangeContent({
                      ...content,
                      experience: [
                        ...content.experience,
                        { id: uid('exp'), company: '', position: '', period: '', description: '' },
                      ],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus size={13} />
                  {vi ? 'Thêm kinh nghiệm' : 'Add experience'}
                </button>
              </div>
            </details>

            {/* Projects */}
            <details className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                {vi ? 'Dự án nổi bật' : 'Projects'} ({content.projects.length})
              </summary>
              <div className="mt-3 space-y-3">
                {content.projects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    className="space-y-2 rounded-lg border border-[#e2e8f0] bg-white p-2.5"
                  >
                    <div className="flex justify-between">
                      <span className="text-[11px] font-bold text-emerald-700">#{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeContent({
                            ...content,
                            projects: content.projects.filter((x) => x.id !== proj.id),
                          })
                        }
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      placeholder={vi ? 'Tên dự án' : 'Project name'}
                      value={proj.name}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          projects: content.projects.map((x) =>
                            x.id === proj.id ? { ...x, name: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        placeholder={vi ? 'Vai trò' : 'Role'}
                        value={proj.role}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            projects: content.projects.map((x) =>
                              x.id === proj.id ? { ...x, role: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                      <input
                        placeholder={vi ? 'Thời gian' : 'Period'}
                        value={proj.period}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            projects: content.projects.map((x) =>
                              x.id === proj.id ? { ...x, period: e.target.value } : x,
                            ),
                          })
                        }
                        className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                    </div>
                    <input
                      placeholder={vi ? 'Công nghệ sử dụng' : 'Tech stack'}
                      value={proj.techStack}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          projects: content.projects.map((x) =>
                            x.id === proj.id ? { ...x, techStack: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                    <textarea
                      rows={3}
                      placeholder={vi ? 'Mô tả dự án' : 'Description'}
                      value={proj.description}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          projects: content.projects.map((x) =>
                            x.id === proj.id ? { ...x, description: e.target.value } : x,
                          ),
                        })
                      }
                      className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onChangeContent({
                      ...content,
                      projects: [
                        ...content.projects,
                        {
                          id: uid('proj'),
                          name: '',
                          role: '',
                          period: '',
                          techStack: '',
                          link: '',
                          description: '',
                        },
                      ],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus size={13} />
                  {vi ? 'Thêm dự án' : 'Add project'}
                </button>
              </div>
            </details>

            {/* Skills */}
            <details className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
              <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                {vi ? 'Kỹ năng' : 'Skills'} ({content.skills.length})
              </summary>
              <div className="mt-3 space-y-2">
                {content.skills.map((skill) => (
                  <div key={skill.id} className="flex items-center gap-2">
                    <input
                      placeholder={vi ? 'Tên kỹ năng' : 'Skill name'}
                      value={skill.name}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          skills: content.skills.map((x) =>
                            x.id === skill.id ? { ...x, name: e.target.value } : x,
                          ),
                        })
                      }
                      className="flex-1 rounded border border-[#cbd5e1] bg-white px-2 py-1 text-xs"
                    />
                    <select
                      aria-label="Skill level"
                      value={skill.level}
                      onChange={(e) =>
                        onChangeContent({
                          ...content,
                          skills: content.skills.map((x) =>
                            x.id === skill.id ? { ...x, level: Number(e.target.value) } : x,
                          ),
                        })
                      }
                      className="rounded border border-[#cbd5e1] bg-white px-1.5 py-1 text-xs"
                    >
                      {[1, 2, 3, 4, 5].map((lv) => (
                        <option key={lv} value={lv}>
                          {lv}/5
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeContent({
                          ...content,
                          skills: content.skills.filter((x) => x.id !== skill.id),
                        })
                      }
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    onChangeContent({
                      ...content,
                      skills: [...content.skills, { id: uid('sk'), name: '', level: 3 }],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                >
                  <Plus size={13} />
                  {vi ? 'Thêm kỹ năng' : 'Add skill'}
                </button>
              </div>
            </details>

            {/* Activities & Certificates */}
            {(['activities', 'certificates'] as const).map((field) => (
              <details key={field} className="rounded-xl border border-[#e2e8f0] bg-[#fcfdfd] p-3">
                <summary className="cursor-pointer text-xs font-bold uppercase tracking-wide text-[#0f172a]">
                  {sectionNames[field]} ({content[field].length})
                </summary>
                <div className="mt-3 space-y-2.5">
                  {content[field].map((item) => (
                    <div
                      key={item.id}
                      className="space-y-1.5 rounded-lg border border-[#e2e8f0] bg-white p-2.5"
                    >
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeContent({
                              ...content,
                              [field]: content[field].filter((x) => x.id !== item.id),
                            })
                          }
                          className="text-red-600 hover:text-red-800"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <input
                        placeholder={vi ? 'Tiêu đề' : 'Title'}
                        value={item.title}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            [field]: content[field].map((x) =>
                              x.id === item.id ? { ...x, title: e.target.value } : x,
                            ),
                          })
                        }
                        className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          placeholder={vi ? 'Tổ chức / Vai trò' : 'Organization'}
                          value={item.subtitle}
                          onChange={(e) =>
                            onChangeContent({
                              ...content,
                              [field]: content[field].map((x) =>
                                x.id === item.id ? { ...x, subtitle: e.target.value } : x,
                              ),
                            })
                          }
                          className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                        />
                        <input
                          placeholder={vi ? 'Thời gian' : 'Period'}
                          value={item.period}
                          onChange={(e) =>
                            onChangeContent({
                              ...content,
                              [field]: content[field].map((x) =>
                                x.id === item.id ? { ...x, period: e.target.value } : x,
                              ),
                            })
                          }
                          className="rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                        />
                      </div>
                      <textarea
                        rows={2}
                        placeholder={vi ? 'Mô tả' : 'Description'}
                        value={item.description}
                        onChange={(e) =>
                          onChangeContent({
                            ...content,
                            [field]: content[field].map((x) =>
                              x.id === item.id ? { ...x, description: e.target.value } : x,
                            ),
                          })
                        }
                        className="w-full rounded border border-[#cbd5e1] px-2 py-1 text-xs"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      onChangeContent({
                        ...content,
                        [field]: [
                          ...content[field],
                          { id: uid(field), title: '', subtitle: '', period: '', description: '' },
                        ],
                      })
                    }
                    className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-emerald-400 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    <Plus size={13} />
                    {vi ? 'Thêm mục' : 'Add item'}
                  </button>
                </div>
              </details>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
