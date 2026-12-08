'use client';

import type { CSSProperties } from 'react';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Trash2 } from 'lucide-react';
import { CvCanvasBlockType, type CvCanvasBlock, type CvTheme } from '@ltwnc/shared/client';
import { A4_HEIGHT, A4_WIDTH } from './cv-paper';

const SNAP_STEP = 8;
const CENTER_SNAP_THRESHOLD = 6;

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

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
  const [drag, setDrag] = useState<{
    kind: 'move' | ResizeCorner;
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
    kind: 'move' | ResizeCorner,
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

    const next = blocks.map((b) => {
      if (b.id !== drag.id) return b;
      if (drag.kind === 'move') {
        let nx = clamp(snap(drag.origX + dx, showGrid), 0, Math.max(0, A4_WIDTH - b.w));
        let ny = clamp(snap(drag.origY + dy, showGrid), 0, Math.max(0, A4_HEIGHT - b.h));

        const centerX = nx + b.w / 2;
        if (Math.abs(centerX - A4_WIDTH / 2) <= CENTER_SNAP_THRESHOLD) {
          nx = Math.round(A4_WIDTH / 2 - b.w / 2);
          nextGuideV = A4_WIDTH / 2;
        }
        const centerY = ny + b.h / 2;
        if (Math.abs(centerY - A4_HEIGHT / 2) <= CENTER_SNAP_THRESHOLD) {
          ny = Math.round(A4_HEIGHT / 2 - b.h / 2);
          nextGuideH = A4_HEIGHT / 2;
        }
        return { ...b, x: nx, y: ny };
      }

      let nx = drag.origX;
      let ny = drag.origY;
      let nw = drag.origW;
      let nh = drag.origH;

      if (drag.kind === 'se' || drag.kind === 'ne') {
        nw = clamp(snap(drag.origW + dx, showGrid), 32, A4_WIDTH - drag.origX);
      }
      if (drag.kind === 'sw' || drag.kind === 'nw') {
        const right = drag.origX + drag.origW;
        nx = clamp(snap(drag.origX + dx, showGrid), 0, right - 32);
        nw = right - nx;
      }
      if (drag.kind === 'se' || drag.kind === 'sw') {
        nh = clamp(snap(drag.origH + dy, showGrid), 16, A4_HEIGHT - drag.origY);
      }
      if (drag.kind === 'ne' || drag.kind === 'nw') {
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

    if (block.type === CvCanvasBlockType.SHAPE) return null;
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
        <div>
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
                border: '1px solid #047857',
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
              border: '1px solid #047857',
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

  const corners: { corner: ResizeCorner; style: CSSProperties; cursor: string }[] = [
    { corner: 'nw', style: { left: -5, top: -5 }, cursor: 'nwse-resize' },
    { corner: 'ne', style: { right: -5, top: -5 }, cursor: 'nesw-resize' },
    { corner: 'sw', style: { left: -5, bottom: -5 }, cursor: 'nesw-resize' },
    { corner: 'se', style: { right: -5, bottom: -5 }, cursor: 'nwse-resize' },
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
              borderLeft: '1.5px dashed #047857',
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
              borderTop: '1.5px dashed #047857',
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
              block.type === CvCanvasBlockType.SECTION;
            const style: CSSProperties = {
              position: 'absolute',
              left: block.x,
              top: block.y,
              width: block.w,
              height: block.h,
              zIndex: isSelected ? Math.max(block.zIndex, 50) : block.zIndex,
              backgroundColor: s.backgroundColor || 'transparent',
              color: s.textColor || '#0f172a',
              borderRadius: s.borderRadius ?? 0,
              fontSize: s.fontSize ?? 13,
              fontWeight: s.fontWeight ?? 'normal',
              textAlign: s.align ?? 'left',
              padding: s.padding ?? 0,
              boxSizing: 'border-box',
              cursor: editingId === block.id ? 'text' : 'move',
              outline: isSelected ? '2px solid #047857' : '1px dashed transparent',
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
                      top: block.y < 42 ? block.h + 8 : -38,
                      right: 0,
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
                      title="Đưa lên trên"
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
                      title="Đưa xuống dưới"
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
                      title="Nhân bản (Ctrl+D)"
                      onClick={() => onDuplicateBlock(block.id)}
                      style={{ padding: 4, color: '#e2e8f0', cursor: 'pointer' }}
                    >
                      <Copy size={13} />
                    </button>
                    <button
                      type="button"
                      title="Xóa (Delete)"
                      onClick={() => onDeleteBlock(block.id)}
                      style={{ padding: 4, color: '#fca5a5', cursor: 'pointer' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                )}

                {/* 4-corner resize handles */}
                {isSelected &&
                  editingId !== block.id &&
                  corners.map(({ corner, style: pos, cursor }) => (
                    <div
                      key={corner}
                      role="presentation"
                      title="Resize"
                      onPointerDown={(e) => startInteraction(e, block, corner)}
                      style={{
                        position: 'absolute',
                        ...pos,
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: '#ffffff',
                        border: '2px solid #047857',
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
