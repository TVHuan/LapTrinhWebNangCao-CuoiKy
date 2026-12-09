'use client';

import type { CSSProperties } from 'react';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { CvCanvasBlockType, type CvCanvasBlock, type CvTheme } from '@ltwnc/shared/client';
import { A4_HEIGHT, A4_WIDTH } from './cv-paper';
import { useLocale } from '@/providers/locale-provider';

const SNAP_STEP = 8;
const SMART_SNAP_THRESHOLD = 5;

type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

function snap(value: number, enabled: boolean) {
  return enabled ? Math.round(value / SNAP_STEP) * SNAP_STEP : Math.round(value);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'CV';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
}

export function CanvasStage({
  blocks,
  selectedId,
  theme,
  zoom,
  showGrid,
  onSelect,
  onChangeBlocks,
  onCommitDragHistory,
  onDuplicateBlock,
  onDeleteBlock,
}: {
  blocks: CvCanvasBlock[];
  selectedId: string | null;
  theme: CvTheme;
  zoom: number;
  showGrid: boolean;
  onSelect: (id: string | null) => void;
  onChangeBlocks: (next: CvCanvasBlock[]) => void;
  onCommitDragHistory: (beforeBlocks: CvCanvasBlock[]) => void;
  onDuplicateBlock: (id: string) => void;
  onDeleteBlock: (id: string) => void;
}) {
  const vi = useLocale().locale === 'vi';
  const L = {
    up: vi ? 'Đưa lên trên' : 'Bring forward',
    down: vi ? 'Đưa xuống dưới' : 'Send backward',
    copy: vi ? 'Nhân bản (Ctrl+D)' : 'Duplicate (Ctrl+D)',
    remove: vi ? 'Xoá (Delete)' : 'Delete (Delete)',
  };
  const [drag, setDrag] = useState<{
    kind: 'move' | ResizeHandle;
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    moved: boolean;
    beforeBlocks: CvCanvasBlock[];
  } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [guides, setGuides] = useState<{ v: number | null; h: number | null }>({
    v: null,
    h: null,
  });

  const fontStack =
    theme.fontFamily === 'serif'
      ? 'Georgia, "Times New Roman", serif'
      : theme.fontFamily === 'mono'
        ? 'ui-monospace, SFMono-Regular, Menlo, monospace'
        : 'var(--font-be-vietnam-pro), system-ui, -apple-system, sans-serif';

  const startInteraction = (
    event: React.PointerEvent,
    block: CvCanvasBlock,
    kind: 'move' | ResizeHandle,
  ) => {
    if (editingId === block.id) return;
    event.stopPropagation();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    onSelect(block.id);
    setEditingId(null);
    setDrag({
      kind,
      id: block.id,
      startX: event.clientX,
      startY: event.clientY,
      origX: block.x,
      origY: block.y,
      origW: block.w,
      origH: block.h,
      moved: false,
      beforeBlocks: blocks,
    });
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    if (!drag) return;
    const dx = (event.clientX - drag.startX) / zoom;
    const dy = (event.clientY - drag.startY) / zoom;
    if (!drag.moved && (Math.abs(dx) > 1 || Math.abs(dy) > 1)) {
      setDrag((prev) => (prev ? { ...prev, moved: true } : null));
    }

    let nextGuideV: number | null = null;
    let nextGuideH: number | null = null;

    const otherBlocks = blocks.filter(
      (other) => other.id !== drag.id && !(other.w >= A4_WIDTH - 4 && other.h >= A4_HEIGHT - 4),
    );
    const vTargets = [0, A4_WIDTH / 2, A4_WIDTH];
    const hTargets = [0, A4_HEIGHT / 2, A4_HEIGHT];
    for (const o of otherBlocks) {
      vTargets.push(o.x, o.x + o.w / 2, o.x + o.w);
      hTargets.push(o.y, o.y + o.h / 2, o.y + o.h);
    }

    const next = blocks.map((b) => {
      if (b.id !== drag.id) return b;
      if (drag.kind === 'move') {
        let nx = clamp(snap(drag.origX + dx, showGrid), 0, Math.max(0, A4_WIDTH - b.w));
        let ny = clamp(snap(drag.origY + dy, showGrid), 0, Math.max(0, A4_HEIGHT - b.h));

        // Multi-object & page-center smart snapping (Canva-style)
        let bestVDist = SMART_SNAP_THRESHOLD + 1;
        let bestNx = nx;
        for (const target of vTargets) {
          const candidates: [number, number][] = [
            [Math.abs(nx - target), target],
            [Math.abs(nx + b.w / 2 - target), target - b.w / 2],
            [Math.abs(nx + b.w - target), target - b.w],
          ];
          for (const [dist, snappedX] of candidates) {
            if (dist < bestVDist) {
              bestVDist = dist;
              bestNx = clamp(Math.round(snappedX), 0, Math.max(0, A4_WIDTH - b.w));
              nextGuideV = target;
            }
          }
        }
        if (bestVDist <= SMART_SNAP_THRESHOLD) {
          nx = bestNx;
        } else {
          nextGuideV = null;
        }

        let bestHDist = SMART_SNAP_THRESHOLD + 1;
        let bestNy = ny;
        for (const target of hTargets) {
          const candidates: [number, number][] = [
            [Math.abs(ny - target), target],
            [Math.abs(ny + b.h / 2 - target), target - b.h / 2],
            [Math.abs(ny + b.h - target), target - b.h],
          ];
          for (const [dist, snappedY] of candidates) {
            if (dist < bestHDist) {
              bestHDist = dist;
              bestNy = clamp(Math.round(snappedY), 0, Math.max(0, A4_HEIGHT - b.h));
              nextGuideH = target;
            }
          }
        }
        if (bestHDist <= SMART_SNAP_THRESHOLD) {
          ny = bestNy;
        } else {
          nextGuideH = null;
        }

        return { ...b, x: nx, y: ny };
      }

      let nx = drag.origX;
      let ny = drag.origY;
      let nw = drag.origW;
      let nh = drag.origH;

      const resizesEast = drag.kind === 'e' || drag.kind === 'ne' || drag.kind === 'se';
      const resizesWest = drag.kind === 'w' || drag.kind === 'nw' || drag.kind === 'sw';
      const resizesSouth = drag.kind === 's' || drag.kind === 'se' || drag.kind === 'sw';
      const resizesNorth = drag.kind === 'n' || drag.kind === 'ne' || drag.kind === 'nw';

      if (resizesEast) {
        nw = clamp(snap(drag.origW + dx, showGrid), 32, A4_WIDTH - drag.origX);
      }
      if (resizesWest) {
        const right = drag.origX + drag.origW;
        nx = clamp(snap(drag.origX + dx, showGrid), 0, right - 32);
        nw = right - nx;
      }
      if (resizesSouth) {
        nh = clamp(snap(drag.origH + dy, showGrid), 16, A4_HEIGHT - drag.origY);
      }
      if (resizesNorth) {
        const bottom = drag.origY + drag.origH;
        ny = clamp(snap(drag.origY + dy, showGrid), 0, bottom - 16);
        nh = bottom - ny;
      }
      return { ...b, x: nx, y: ny, w: nw, h: nh };
    });

    setGuides({ v: nextGuideV, h: nextGuideH });
    onChangeBlocks(next);
  };

  const handlePointerUp = () => {
    if (!drag) return;
    const completed = drag;
    setDrag(null);
    setGuides({ v: null, h: null });
    if (completed.moved) {
      onCommitDragHistory(completed.beforeBlocks);
    }
  };

  const updateInlineText = (id: string, nextText: string) => {
    onChangeBlocks(blocks.map((b) => (b.id === id ? { ...b, text: nextText } : b)));
  };

  const renderBlockContent = (block: CvCanvasBlock) => {
    const s = block.style ?? {};
    const isEditing = editingId === block.id;

    if (block.type === CvCanvasBlockType.SHAPE) {
      if (!block.imageUrl) return null;
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={block.imageUrl}
          alt={block.title || ''}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            borderRadius: s.borderRadius ?? 0,
            pointerEvents: 'none',
            display: 'block',
          }}
        />
      );
    }
    if (block.type === CvCanvasBlockType.DIVIDER) {
      return (
        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center' }}>
          <div
            style={{
              width: '100%',
              height: 2,
              backgroundColor: s.borderColor || s.backgroundColor || theme.primaryColor,
            }}
          />
        </div>
      );
    }
    if (block.type === CvCanvasBlockType.AVATAR) {
      const size = Math.min(block.w, block.h);
      return (
        <div
          style={{
            width: size,
            height: size,
            borderRadius: s.borderRadius !== undefined ? `${s.borderRadius}px` : '50%',
            border: `3px solid ${s.borderColor || '#ffffff'}`,
            overflow: 'hidden',
            background: s.backgroundColor || '#334155',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: Math.round(size * 0.28),
            color: '#f8fafc',
          }}
        >
          {block.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={block.imageUrl}
              alt={block.title || 'Avatar'}
              style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }}
            />
          ) : (
            initials(block.title || '')
          )}
        </div>
      );
    }
    if (block.type === CvCanvasBlockType.HEADING) {
      return (
        <div>
          {isEditing ? (
            <input
              autoFocus
              value={block.title ?? ''}
              onChange={(e) =>
                onChangeBlocks(
                  blocks.map((b) => (b.id === block.id ? { ...b, title: e.target.value } : b)),
                )
              }
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' || e.key === 'Enter') setEditingId(null);
              }}
              style={{
                width: '100%',
                background: 'rgba(255,255,255,0.18)',
                color: 'inherit',
                fontSize: s.fontSize ?? 26,
                fontWeight: 800,
                border: '1px solid rgba(255,255,255,0.5)',
                borderRadius: 4,
                outline: 'none',
              }}
            />
          ) : (
            <div style={{ fontSize: s.fontSize ?? 26, fontWeight: 800, lineHeight: 1.15 }}>
              {block.title || block.text}
            </div>
          )}
          {block.title && block.text && !isEditing && (
            <div style={{ fontSize: 14, opacity: 0.9, marginTop: 4, fontWeight: 500 }}>
              {block.text}
            </div>
          )}
        </div>
      );
    }
    if (block.type === CvCanvasBlockType.CONTACT || block.type === CvCanvasBlockType.SKILLS) {
      return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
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
          {isEditing ? (
            <textarea
              autoFocus
              value={(block.items ?? []).join('\n')}
              onChange={(e) =>
                onChangeBlocks(
                  blocks.map((b) =>
                    b.id === block.id ? { ...b, items: e.target.value.split('\n') } : b,
                  ),
                )
              }
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingId(null);
              }}
              style={{
                flex: 1,
                width: '100%',
                resize: 'none',
                background: 'rgba(255,255,255,0.22)',
                color: 'inherit',
                fontSize: s.fontSize ?? 12,
                lineHeight: 1.45,
                border: '1px solid #0f5d4e',
                borderRadius: 4,
                padding: 4,
                outline: 'none',
              }}
            />
          ) : (
            <ul
              style={{
                margin: 0,
                paddingLeft: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 4,
              }}
            >
              {(block.items ?? []).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    if (block.type === CvCanvasBlockType.SECTION) {
      return (
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {block.title && (
            <div
              style={{
                fontWeight: 700,
                fontSize: 13,
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
                color: s.borderColor || theme.primaryColor,
                borderBottom: `2px solid ${s.borderColor || theme.primaryColor}`,
                paddingBottom: 4,
                marginBottom: 8,
              }}
            >
              {block.title}
            </div>
          )}
          {isEditing ? (
            <textarea
              autoFocus
              value={block.text ?? ''}
              onChange={(e) => updateInlineText(block.id, e.target.value)}
              onBlur={() => setEditingId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEditingId(null);
              }}
              style={{
                flex: 1,
                width: '100%',
                resize: 'none',
                background: 'rgba(255,255,255,0.85)',
                color: s.textColor || '#0f172a',
                fontSize: s.fontSize ?? 13,
                lineHeight: 1.45,
                border: '1px solid #0f5d4e',
                borderRadius: 4,
                padding: 4,
                outline: 'none',
              }}
            />
          ) : (
            <div style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>{block.text}</div>
          )}
        </div>
      );
    }
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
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
        {isEditing ? (
          <textarea
            autoFocus
            value={block.text ?? ''}
            onChange={(e) => updateInlineText(block.id, e.target.value)}
            onBlur={() => setEditingId(null)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditingId(null);
            }}
            style={{
              flex: 1,
              width: '100%',
              resize: 'none',
              background: 'rgba(255,255,255,0.18)',
              color: 'inherit',
              fontSize: s.fontSize ?? 13,
              lineHeight: 1.45,
              border: '1px solid #0f5d4e',
              borderRadius: 4,
              padding: 4,
              outline: 'none',
            }}
          />
        ) : (
          <div style={{ whiteSpace: 'pre-line', lineHeight: 1.45 }}>{block.text}</div>
        )}
      </div>
    );
  };

  const handles: {
    handle: ResizeHandle;
    style: CSSProperties;
    cursor: string;
    isEdge?: boolean;
  }[] = [
    {
      handle: 'nw',
      style: { left: -5, top: -5, width: 10, height: 10, borderRadius: 3 },
      cursor: 'nwse-resize',
    },
    {
      handle: 'ne',
      style: { right: -5, top: -5, width: 10, height: 10, borderRadius: 3 },
      cursor: 'nesw-resize',
    },
    {
      handle: 'sw',
      style: { left: -5, bottom: -5, width: 10, height: 10, borderRadius: 3 },
      cursor: 'nesw-resize',
    },
    {
      handle: 'se',
      style: { right: -5, bottom: -5, width: 10, height: 10, borderRadius: 3 },
      cursor: 'nwse-resize',
    },
    {
      handle: 'n',
      style: { left: '50%', top: -4, width: 18, height: 6, marginLeft: -9, borderRadius: 999 },
      cursor: 'ns-resize',
      isEdge: true,
    },
    {
      handle: 's',
      style: { left: '50%', bottom: -4, width: 18, height: 6, marginLeft: -9, borderRadius: 999 },
      cursor: 'ns-resize',
      isEdge: true,
    },
    {
      handle: 'w',
      style: { top: '50%', left: -4, width: 6, height: 18, marginTop: -9, borderRadius: 999 },
      cursor: 'ew-resize',
      isEdge: true,
    },
    {
      handle: 'e',
      style: { top: '50%', right: -4, width: 6, height: 18, marginTop: -9, borderRadius: 999 },
      cursor: 'ew-resize',
      isEdge: true,
    },
  ];

  return (
    <div
      style={{
        width: Math.round(A4_WIDTH * zoom),
        height: Math.round(A4_HEIGHT * zoom),
        position: 'relative',
      }}
    >
      <div
        onPointerDown={() => {
          onSelect(null);
          setEditingId(null);
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
          width: A4_WIDTH,
          height: A4_HEIGHT,
          backgroundColor: '#ffffff',
          backgroundImage: showGrid ? 'radial-gradient(#cbd5e1 1px, transparent 1px)' : undefined,
          backgroundSize: showGrid ? '16px 16px' : undefined,
          fontFamily: fontStack,
          position: 'relative',
          overflow: 'visible',
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
          boxShadow: '0 20px 50px rgba(15, 23, 42, 0.16)',
          userSelect: drag ? 'none' : undefined,
        }}
      >
        {/* Smart center alignment guides */}
        {guides.v !== null && (
          <div
            style={{
              position: 'absolute',
              left: guides.v,
              top: 0,
              bottom: 0,
              width: 1,
              borderLeft: '1.5px dashed #0f5d4e',
              zIndex: 98,
              pointerEvents: 'none',
            }}
          />
        )}
        {guides.h !== null && (
          <div
            style={{
              position: 'absolute',
              top: guides.h,
              left: 0,
              right: 0,
              height: 1,
              borderTop: '1.5px dashed #0f5d4e',
              zIndex: 98,
              pointerEvents: 'none',
            }}
          />
        )}

        {[...blocks]
          .sort((a, b) => a.zIndex - b.zIndex)
          .map((block) => {
            const s = block.style ?? {};
            const isSelected = block.id === selectedId;
            const canInlineEdit =
              block.type === CvCanvasBlockType.HEADING ||
              block.type === CvCanvasBlockType.TEXT ||
              block.type === CvCanvasBlockType.SECTION ||
              block.type === CvCanvasBlockType.CONTACT ||
              block.type === CvCanvasBlockType.SKILLS;
            const isFullPageBg = block.w >= A4_WIDTH - 4 && block.h >= A4_HEIGHT - 4;
            const style: CSSProperties = {
              position: 'absolute',
              left: block.x,
              top: block.y,
              width: block.w,
              height: block.h,
              zIndex: isSelected && !isFullPageBg ? Math.max(block.zIndex, 50) : block.zIndex,
              backgroundColor: s.backgroundColor || 'transparent',
              color: s.textColor || '#0f172a',
              borderRadius: s.borderRadius ?? 0,
              fontSize: s.fontSize ?? 13,
              fontWeight: s.fontWeight ?? 'normal',
              textAlign: s.align ?? 'left',
              padding: s.padding ?? 0,
              boxSizing: 'border-box',
              cursor: editingId === block.id ? 'text' : 'move',
              outline: isSelected ? '2px solid #0f5d4e' : '1px dashed transparent',
              outlineOffset: isSelected ? 1 : 0,
              border:
                block.type === CvCanvasBlockType.SHAPE && s.borderColor
                  ? `1.5px solid ${s.borderColor}`
                  : undefined,
            };

            return (
              <div
                key={block.id}
                style={style}
                onPointerDown={(e) => startInteraction(e, block, 'move')}
                onDoubleClick={(e) => {
                  if (!canInlineEdit) return;
                  e.stopPropagation();
                  onCommitDragHistory(blocks);
                  setEditingId(block.id);
                }}
              >
                {renderBlockContent(block)}

                {/* Floating Canva-style quick toolbar */}
                {isSelected && editingId !== block.id && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    style={{
                      position: 'absolute',
                      top: isFullPageBg ? 10 : block.y < 42 ? block.h + 8 : -38,
                      right: isFullPageBg ? 10 : 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 2,
                      padding: '3px 5px',
                      borderRadius: 8,
                      background: '#0f172a',
                      color: '#ffffff',
                      boxShadow: '0 6px 18px rgba(15,23,42,0.28)',
                      zIndex: 100,
                    }}
                  >
                    <button
                      type="button"
                      title={L.up}
                      aria-label={L.up}
                      onClick={() => {
                        onCommitDragHistory(blocks);
                        onChangeBlocks(
                          blocks.map((b) =>
                            b.id === block.id ? { ...b, zIndex: Math.min(90, b.zIndex + 1) } : b,
                          ),
                        );
                      }}
                      style={{ padding: 4, color: '#e2e8f0', cursor: 'pointer' }}
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      title={L.down}
                      aria-label={L.down}
                      onClick={() => {
                        onCommitDragHistory(blocks);
                        onChangeBlocks(
                          blocks.map((b) =>
                            b.id === block.id ? { ...b, zIndex: Math.max(0, b.zIndex - 1) } : b,
                          ),
                        );
                      }}
                      style={{ padding: 4, color: '#e2e8f0', cursor: 'pointer' }}
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      title={L.copy}
                      aria-label={L.copy}
                      onClick={() => onDuplicateBlock(block.id)}
                      style={{ padding: 4, color: '#e2e8f0', cursor: 'pointer' }}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      title={L.remove}
                      aria-label={L.remove}
                      onClick={() => onDeleteBlock(block.id)}
                      style={{ padding: 4, color: '#fca5a5', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}

                {/* 8-point Canva-style resize handles */}
                {isSelected &&
                  editingId !== block.id &&
                  handles.map(({ handle, style: pos, cursor }) => (
                    <div
                      key={handle}
                      role="presentation"
                      title={vi ? 'Kéo để đổi kích thước' : 'Drag to resize'}
                      onPointerDown={(e) => startInteraction(e, block, handle)}
                      style={{
                        position: 'absolute',
                        ...pos,
                        background: '#ffffff',
                        border: '2px solid #0f5d4e',
                        cursor,
                        zIndex: 99,
                      }}
                    />
                  ))}
              </div>
            );
          })}
      </div>
    </div>
  );
}
