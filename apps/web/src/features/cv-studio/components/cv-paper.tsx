'use client';

import type { CSSProperties } from 'react';
import {
  CvCanvasBlockType,
  CvDocumentMode,
  type CvCanvasBlock,
  type CvSectionKey,
  type CvStructuredContent,
  type CvTheme,
  type Locale,
} from '@ltwnc/shared/client';
import { Calendar, Globe, Mail, MapPin, Phone } from 'lucide-react';

export const A4_WIDTH = 794;
export const A4_HEIGHT = 1123;

const FONT_STACK: Record<CvTheme['fontFamily'], string> = {
  sans: 'var(--font-be-vietnam-pro), system-ui, -apple-system, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};

const BASE_FONT_PX: Record<CvTheme['fontSize'], number> = {
  sm: 12,
  md: 13,
  lg: 14.5,
};

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CV';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

function sectionTitle(key: CvSectionKey, locale: Locale) {
  const vi = locale === 'vi';
  switch (key) {
    case 'summary':
      return vi ? 'Mục tiêu nghề nghiệp' : 'Career Objective';
    case 'education':
      return vi ? 'Học vấn' : 'Education';
    case 'experience':
      return vi ? 'Kinh nghiệm làm việc' : 'Work Experience';
    case 'projects':
      return vi ? 'Dự án nổi bật' : 'Projects';
    case 'skills':
      return vi ? 'Kỹ năng' : 'Skills';
    case 'activities':
      return vi ? 'Hoạt động' : 'Activities';
    case 'certificates':
      return vi ? 'Chứng chỉ' : 'Certificates';
  }
}

function AvatarBadge({
  avatarUrl,
  name,
  size = 92,
  borderColor = '#e2e8f0',
  rounded = '50%',
}: {
  avatarUrl: string;
  name: string;
  size?: number;
  borderColor?: string;
  rounded?: string;
}) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        border: `3px solid ${borderColor}`,
        overflow: 'hidden',
        background: '#e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 700,
        fontSize: Math.round(size * 0.28),
        color: '#334155',
        flexShrink: 0,
      }}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarUrl}
          alt={name || 'Avatar'}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      ) : (
        initials(name)
      )}
    </div>
  );
}

function renderSectionBody(
  key: CvSectionKey,
  content: CvStructuredContent,
  primary: string,
  darkBg = false,
) {
  const mutedColor = darkBg ? '#cbd5e1' : '#64748b';
  const textColor = darkBg ? '#f1f5f9' : '#1e293b';

  if (key === 'summary') {
    if (!content.personal.summary) return null;
    return (
      <p style={{ margin: 0, whiteSpace: 'pre-line', color: textColor }}>
        {content.personal.summary}
      </p>
    );
  }
  if (key === 'education') {
    if (!content.education.length) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {content.education.map((edu) => (
          <div key={edu.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ color: textColor }}>{edu.school}</strong>
              <span style={{ color: mutedColor, fontSize: '0.9em', whiteSpace: 'nowrap' }}>
                {edu.period}
              </span>
            </div>
            <div style={{ color: mutedColor }}>
              {edu.major}
              {edu.gpa ? ` · GPA: ${edu.gpa}` : ''}
            </div>
            {edu.details && (
              <p style={{ margin: '4px 0 0', whiteSpace: 'pre-line', color: textColor }}>
                {edu.details}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (key === 'experience') {
    if (!content.experience.length) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {content.experience.map((exp) => (
          <div key={exp.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ color: textColor }}>{exp.position}</strong>
              <span style={{ color: mutedColor, fontSize: '0.9em', whiteSpace: 'nowrap' }}>
                {exp.period}
              </span>
            </div>
            <div style={{ color: darkBg ? '#94a3b8' : primary, fontWeight: 600 }}>
              {exp.company}
            </div>
            {exp.description && (
              <p style={{ margin: '4px 0 0', whiteSpace: 'pre-line', color: textColor }}>
                {exp.description}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (key === 'projects') {
    if (!content.projects.length) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {content.projects.map((proj) => (
          <div key={proj.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ color: textColor }}>
                {proj.name}
                {proj.role ? ` · ${proj.role}` : ''}
              </strong>
              <span style={{ color: mutedColor, fontSize: '0.9em', whiteSpace: 'nowrap' }}>
                {proj.period}
              </span>
            </div>
            {proj.techStack && (
              <div style={{ color: darkBg ? '#94a3b8' : primary, fontSize: '0.92em' }}>
                {proj.techStack}
              </div>
            )}
            {proj.description && (
              <p style={{ margin: '4px 0 0', whiteSpace: 'pre-line', color: textColor }}>
                {proj.description}
              </p>
            )}
          </div>
        ))}
      </div>
    );
  }
  if (key === 'skills') {
    if (!content.skills.length) return null;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {content.skills.map((skill) => (
          <div key={skill.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ color: textColor, fontWeight: 500 }}>{skill.name}</span>
              <span style={{ color: mutedColor, fontSize: '0.85em' }}>{skill.level}/5</span>
            </div>
            <div
              style={{
                height: 6,
                borderRadius: 999,
                background: darkBg ? 'rgba(255,255,255,0.18)' : '#e2e8f0',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, Math.max(20, skill.level * 20))}%`,
                  height: '100%',
                  background: darkBg ? '#34d399' : primary,
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    );
  }
  const extras = key === 'activities' ? content.activities : content.certificates;
  if (!extras.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {extras.map((item) => (
        <div key={item.id}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <strong style={{ color: textColor }}>{item.title}</strong>
            <span style={{ color: mutedColor, fontSize: '0.9em', whiteSpace: 'nowrap' }}>
              {item.period}
            </span>
          </div>
          {item.subtitle && <div style={{ color: mutedColor }}>{item.subtitle}</div>}
          {item.description && (
            <p style={{ margin: '3px 0 0', whiteSpace: 'pre-line', color: textColor }}>
              {item.description}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function ContactRow({
  personal,
  color = '#475569',
  vertical = false,
}: {
  personal: CvStructuredContent['personal'];
  color?: string;
  vertical?: boolean;
}) {
  const entries = [
    { Icon: Phone, val: personal.phone },
    { Icon: Mail, val: personal.email },
    { Icon: MapPin, val: personal.location },
    { Icon: Globe, val: personal.website },
    { Icon: Calendar, val: personal.dob },
  ].filter((x) => Boolean(x.val));

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: vertical ? 'column' : 'row',
        flexWrap: 'wrap',
        gap: vertical ? 7 : '6px 16px',
        color,
        fontSize: '0.92em',
      }}
    >
      {entries.map(({ Icon, val }, idx) => (
        <span key={idx} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon size={13} style={{ flexShrink: 0 }} />
          <span>{val}</span>
        </span>
      ))}
    </div>
  );
}

function renderCanvasBlockStatic(block: CvCanvasBlock) {
  const s = block.style ?? {};
  const boxStyle: CSSProperties = {
    position: 'absolute',
    left: block.x,
    top: block.y,
    width: block.w,
    height: block.h,
    zIndex: block.zIndex,
    backgroundColor: s.backgroundColor || 'transparent',
    color: s.textColor || '#0f172a',
    borderRadius: s.borderRadius ?? 0,
    fontSize: s.fontSize ?? 13,
    fontWeight: s.fontWeight ?? 'normal',
    textAlign: s.align ?? 'left',
    padding: s.padding ?? 0,
    overflow: 'hidden',
    boxSizing: 'border-box',
  };

  if (block.type === CvCanvasBlockType.SHAPE) {
    return (
      <div
        key={block.id}
        style={{
          ...boxStyle,
          border: s.borderColor ? `1.5px solid ${s.borderColor}` : undefined,
        }}
      >
        {block.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={block.imageUrl}
            alt={block.title || ''}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        )}
      </div>
    );
  }
  if (block.type === CvCanvasBlockType.DIVIDER) {
    return (
      <div
        key={block.id}
        style={{
          ...boxStyle,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            height: 2,
            backgroundColor: s.borderColor || s.backgroundColor || '#047857',
          }}
        />
      </div>
    );
  }
  if (block.type === CvCanvasBlockType.AVATAR) {
    return (
      <div key={block.id} style={boxStyle}>
        <AvatarBadge
          avatarUrl={block.imageUrl ?? ''}
          name={block.title ?? ''}
          size={Math.min(block.w, block.h)}
          borderColor={s.borderColor ?? '#ffffff'}
          rounded={s.borderRadius !== undefined ? `${s.borderRadius}px` : '50%'}
        />
      </div>
    );
  }
  if (block.type === CvCanvasBlockType.HEADING) {
    return (
      <div key={block.id} style={boxStyle}>
        <div style={{ fontSize: s.fontSize ?? 26, fontWeight: 800, lineHeight: 1.15 }}>
          {block.title || block.text}
        </div>
        {block.title && block.text && (
          <div style={{ fontSize: 14, opacity: 0.9, marginTop: 4, fontWeight: 500 }}>
            {block.text}
          </div>
        )}
      </div>
    );
  }
  if (block.type === CvCanvasBlockType.CONTACT || block.type === CvCanvasBlockType.SKILLS) {
    return (
      <div key={block.id} style={boxStyle}>
        {block.title && (
          <div
            style={{
              fontWeight: 700,
              fontSize: 12,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              marginBottom: 8,
              borderBottom: '1px solid rgba(255,255,255,0.2)',
              paddingBottom: 4,
            }}
          >
            {block.title}
          </div>
        )}
        <ul
          style={{ margin: 0, paddingLeft: 14, display: 'flex', flexDirection: 'column', gap: 4 }}
        >
          {(block.items ?? []).map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    );
  }
  if (block.type === CvCanvasBlockType.SECTION) {
    return (
      <div key={block.id} style={boxStyle}>
        {block.title && (
          <div
            style={{
              fontWeight: 700,
              fontSize: 13,
              letterSpacing: '0.05em',
              textTransform: 'uppercase',
              color: s.borderColor || '#047857',
              borderBottom: `2px solid ${s.borderColor || '#047857'}`,
              paddingBottom: 4,
              marginBottom: 8,
            }}
          >
            {block.title}
          </div>
        )}
        <div style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>{block.text}</div>
      </div>
    );
  }
  return (
    <div key={block.id} style={boxStyle}>
      {block.title && (
        <div
          style={{
            fontWeight: 700,
            fontSize: 12,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            marginBottom: 6,
          }}
        >
          {block.title}
        </div>
      )}
      <div style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>{block.text}</div>
    </div>
  );
}

export function CvPaper({
  mode,
  templateKey,
  locale,
  theme,
  content,
  canvasBlocks = [],
  scale = 1,
}: {
  mode: CvDocumentMode;
  templateKey: string;
  locale: Locale;
  theme: CvTheme;
  content: CvStructuredContent;
  canvasBlocks?: CvCanvasBlock[];
  scale?: number;
}) {
  const visibleSections = content.sectionOrder.filter((s) => !content.hiddenSections.includes(s));
  const rootStyle: CSSProperties = {
    width: A4_WIDTH,
    minHeight: A4_HEIGHT,
    background: '#ffffff',
    color: '#0f172a',
    fontFamily: FONT_STACK[theme.fontFamily],
    fontSize: BASE_FONT_PX[theme.fontSize],
    lineHeight: theme.lineHeight,
    position: 'relative',
    boxSizing: 'border-box',
    transform: scale === 1 ? undefined : `scale(${scale})`,
    transformOrigin: 'top left',
  };

  let inner: React.ReactNode;

  if (mode === CvDocumentMode.CANVAS) {
    inner = (
      <div style={{ ...rootStyle, height: A4_HEIGHT, overflow: 'hidden' }}>
        {[...canvasBlocks]
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((block) => renderCanvasBlockStatic(block))}
      </div>
    );
  } else if (templateKey === 'professional-sidebar') {
    const leftKeys: CvSectionKey[] = ['summary', 'skills', 'certificates'].filter((k) =>
      visibleSections.includes(k as CvSectionKey),
    ) as CvSectionKey[];
    const rightKeys = visibleSections.filter((k) => !leftKeys.includes(k));

    inner = (
      <div style={{ ...rootStyle, display: 'grid', gridTemplateColumns: '264px 1fr' }}>
        <aside
          style={{
            background: '#2b3340',
            color: '#f1f5f9',
            padding: '28px 22px',
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <AvatarBadge
              avatarUrl={content.personal.avatarUrl}
              name={content.personal.fullName}
              size={112}
              borderColor="#64748b"
              rounded="10px"
            />
          </div>
          <div>
            <div
              style={{
                fontWeight: 700,
                fontSize: 12,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                borderBottom: '1px solid rgba(255,255,255,0.25)',
                paddingBottom: 5,
                marginBottom: 10,
              }}
            >
              {locale === 'vi' ? 'Thông tin cá nhân' : 'Contact'}
            </div>
            <ContactRow personal={content.personal} color="#e2e8f0" vertical />
          </div>
          {leftKeys.map((key) => {
            const body = renderSectionBody(key, content, theme.primaryColor, true);
            if (!body) return null;
            return (
              <section key={key}>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: 12,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    borderBottom: '1px solid rgba(255,255,255,0.25)',
                    paddingBottom: 5,
                    marginBottom: 10,
                  }}
                >
                  {sectionTitle(key, locale)}
                </div>
                {body}
              </section>
            );
          })}
        </aside>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <header
            style={{
              background: theme.primaryColor,
              color: '#ffffff',
              padding: '32px 30px',
            }}
          >
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, lineHeight: 1.15 }}>
              {content.personal.fullName || (locale === 'vi' ? 'Họ và tên' : 'Full Name')}
            </h1>
            <div style={{ marginTop: 6, fontSize: 14, letterSpacing: '0.08em', opacity: 0.92 }}>
              {(content.personal.roleTitle || '').toUpperCase()}
            </div>
          </header>
          <div style={{ padding: '26px 30px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            {rightKeys.map((key) => {
              const body = renderSectionBody(key, content, theme.primaryColor, false);
              if (!body) return null;
              return (
                <section key={key}>
                  <h2
                    style={{
                      margin: '0 0 10px',
                      fontSize: 14,
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      background: '#f1f5f9',
                      borderLeft: `4px solid ${theme.primaryColor}`,
                      padding: '5px 10px',
                      color: '#0f172a',
                    }}
                  >
                    {sectionTitle(key, locale)}
                  </h2>
                  {body}
                </section>
              );
            })}
          </div>
        </div>
      </div>
    );
  } else if (templateKey === 'impressive-banner') {
    inner = (
      <div style={rootStyle}>
        <header
          style={{
            background: theme.primaryColor,
            color: '#ffffff',
            padding: '30px 36px',
            display: 'flex',
            alignItems: 'center',
            gap: 24,
          }}
        >
          <AvatarBadge
            avatarUrl={content.personal.avatarUrl}
            name={content.personal.fullName}
            size={96}
            borderColor="rgba(255,255,255,0.65)"
          />
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800 }}>
              {content.personal.fullName}
            </h1>
            <div style={{ fontSize: 15, opacity: 0.92, margin: '4px 0 10px', fontWeight: 500 }}>
              {content.personal.roleTitle}
            </div>
            <ContactRow personal={content.personal} color="rgba(255,255,255,0.92)" />
          </div>
        </header>
        <div
          style={{
            padding: '26px 36px',
            display: 'grid',
            gridTemplateColumns: '1.55fr 1fr',
            gap: 26,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {visibleSections
              .filter((k) => !['skills', 'certificates'].includes(k))
              .map((key) => {
                const body = renderSectionBody(key, content, theme.primaryColor);
                if (!body) return null;
                return (
                  <section key={key}>
                    <h2
                      style={{
                        margin: '0 0 8px',
                        fontSize: 14,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: theme.primaryColor,
                        borderBottom: `2px solid ${theme.primaryColor}`,
                        paddingBottom: 4,
                      }}
                    >
                      {sectionTitle(key, locale)}
                    </h2>
                    {body}
                  </section>
                );
              })}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {visibleSections
              .filter((k) => ['skills', 'certificates'].includes(k))
              .map((key) => {
                const body = renderSectionBody(key, content, theme.primaryColor);
                if (!body) return null;
                return (
                  <section
                    key={key}
                    style={{
                      background: '#f8fafc',
                      borderRadius: 10,
                      padding: 16,
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <h2
                      style={{
                        margin: '0 0 10px',
                        fontSize: 13.5,
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: theme.primaryColor,
                      }}
                    >
                      {sectionTitle(key, locale)}
                    </h2>
                    {body}
                  </section>
                );
              })}
          </div>
        </div>
      </div>
    );
  } else if (templateKey === 'harvard-classic' || templateKey === 'ats-standard') {
    const isHarvard = templateKey === 'harvard-classic';
    inner = (
      <div style={{ ...rootStyle, padding: '36px 42px' }}>
        <header
          style={{
            textAlign: isHarvard ? 'center' : 'left',
            borderBottom: `2px solid ${theme.primaryColor}`,
            paddingBottom: 14,
            marginBottom: 18,
          }}
        >
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#0f172a' }}>
            {content.personal.fullName}
          </h1>
          <div
            style={{
              fontSize: 14,
              color: theme.primaryColor,
              fontWeight: 600,
              margin: '4px 0 8px',
            }}
          >
            {content.personal.roleTitle}
          </div>
          <div style={{ display: 'flex', justifyContent: isHarvard ? 'center' : 'flex-start' }}>
            <ContactRow personal={content.personal} color="#334155" />
          </div>
        </header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {visibleSections.map((key) => {
            const body = renderSectionBody(key, content, theme.primaryColor);
            if (!body) return null;
            return (
              <section key={key}>
                <h2
                  style={{
                    margin: '0 0 8px',
                    fontSize: 13.5,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: theme.primaryColor,
                    borderBottom: '1px solid #cbd5e1',
                    paddingBottom: 3,
                  }}
                >
                  {sectionTitle(key, locale)}
                </h2>
                {body}
              </section>
            );
          })}
        </div>
      </div>
    );
  } else {
    // modern-emerald & simple-clean
    const isModern = templateKey === 'modern-emerald';
    inner = (
      <div style={{ ...rootStyle, padding: '32px 38px' }}>
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            borderBottom: `3px solid ${theme.primaryColor}`,
            paddingBottom: 18,
            marginBottom: 20,
          }}
        >
          <AvatarBadge
            avatarUrl={content.personal.avatarUrl}
            name={content.personal.fullName}
            size={88}
            borderColor={theme.primaryColor}
            rounded={isModern ? '14px' : '50%'}
          />
          <div style={{ flex: 1 }}>
            <h1 style={{ margin: 0, fontSize: 27, fontWeight: 800, color: '#0f172a' }}>
              {content.personal.fullName}
            </h1>
            <div
              style={{
                fontSize: 14.5,
                fontWeight: 600,
                color: theme.primaryColor,
                margin: '3px 0 9px',
              }}
            >
              {content.personal.roleTitle}
            </div>
            <ContactRow personal={content.personal} />
          </div>
        </header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {visibleSections.map((key) => {
            const body = renderSectionBody(key, content, theme.primaryColor);
            if (!body) return null;
            return (
              <section key={key}>
                <h2
                  style={{
                    margin: '0 0 8px',
                    fontSize: 14,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: theme.primaryColor,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {isModern && (
                    <span
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        background: theme.primaryColor,
                        display: 'inline-block',
                      }}
                    />
                  )}
                  <span>{sectionTitle(key, locale)}</span>
                </h2>
                {body}
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  if (scale === 1) return inner;
  return (
    <div
      style={{
        width: Math.round(A4_WIDTH * scale),
        height: Math.round(A4_HEIGHT * scale),
        overflow: 'hidden',
        position: 'relative',
      }}
    >
      {inner}
    </div>
  );
}
