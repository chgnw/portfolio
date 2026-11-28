"use client";

import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";

interface DragState {
  from: number;
  over: number;
  dx: number;
  dy: number;
}

/** Six-dot grip drawn as an icon, so a handle reads as "drag me" at any size. */
export function GripIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {[6, 12, 18].map((y) => (
        <g key={y}>
          <circle cx="9" cy={y} r="1.6" />
          <circle cx="15" cy={y} r="1.6" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Drag-and-drop reordering for a list or grid, with pointer events so it works
 * with a mouse, a pen and touch. Drag starts from the handle; while dragging the
 * item follows the pointer and the slot it would land in is marked. The handle
 * is a focusable button: arrow keys move the item one place for keyboard users.
 */
export function useSortable(count: number, onMove: (from: number, to: number) => void) {
  const items = useRef<(HTMLElement | null)[]>([]);
  const handles = useRef<(HTMLButtonElement | null)[]>([]);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const [drag, setDrag] = useState<DragState | null>(null);

  const focusHandle = (i: number) => requestAnimationFrame(() => handles.current[i]?.focus());

  const start = useCallback((index: number) => (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    let state: DragState = { from: index, over: index, dx: 0, dy: 0 };
    setDrag(state);

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      // The slot whose centre is nearest the pointer. The dragged item is measured
      // where it started (its box minus the drag offset).
      let over = index;
      let best = Infinity;
      items.current.forEach((el, k) => {
        if (!el || k >= count) return;
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2 - (k === index ? dx : 0);
        const cy = r.top + r.height / 2 - (k === index ? dy : 0);
        const d = (ev.clientX - cx) ** 2 + (ev.clientY - cy) ** 2;
        if (d < best) {
          best = d;
          over = k;
        }
      });
      state = { from: index, over, dx, dy };
      setDrag(state);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDrag(null);
      if (state.over !== state.from) onMoveRef.current(state.from, state.over);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }, [count]);

  const onKey = (index: number) => (e: KeyboardEvent) => {
    const step = e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : 0;
    const to = index + step;
    if (!step || to < 0 || to >= count) return;
    e.preventDefault();
    onMoveRef.current(index, to);
    focusHandle(to);
  };

  return {
    dragging: drag,
    /** Spread on each sortable item. */
    itemProps: (index: number) => {
      const isDragged = drag?.from === index;
      const style: CSSProperties | undefined = isDragged
        ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, zIndex: 20, position: "relative", transition: "none" }
        : undefined;
      return {
        ref: (el: HTMLElement | null) => {
          items.current[index] = el;
        },
        style,
        "data-dragging": isDragged || undefined,
      };
    },
    /** Spread on each item's drag handle (a <button>). */
    handleProps: (index: number, label = "Drag to reorder") => ({
      ref: (el: HTMLButtonElement | null) => {
        handles.current[index] = el;
      },
      type: "button" as const,
      "aria-label": `${label}. Arrow keys move it one place.`,
      title: label,
      onPointerDown: start(index),
      onKeyDown: onKey(index),
      style: { touchAction: "none", cursor: drag ? "grabbing" : "grab" } as CSSProperties,
    }),
    /** Where the drop marker goes for an item: before or after it, or nowhere. */
    dropAt: (index: number): "before" | "after" | null => {
      if (!drag || drag.over === drag.from || index !== drag.over) return null;
      return drag.over < drag.from ? "before" : "after";
    },
  };
}

/** Moves one entry of an array to another position. */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
