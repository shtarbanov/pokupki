/* Drag to reorder, with SortableJS: useSortable() makes the children of an element draggable (a
   long press on a touch screen). Sortable moves the element dragged; it is put back where React
   drew it, and onMove(from, to) (indexes among the draggable children) saves the new order, which
   React then draws. */
// @ts-check
import { useEffect, useRef } from 'react';
import Sortable from 'sortablejs';

/** What every drag shares: a long press on a touch screen, a little movement before it starts. */
const DRAGGING = {
  animation: 150,
  delayOnTouchOnly: true,
  touchStartThreshold: 6,
  forceFallback: true,
  fallbackTolerance: 4,
  ghostClass: 'drag-ghost',
  chosenClass: 'drag-chosen',
  preventOnFilter: false
};

/** Makes an element's children draggable while `on`.
    @param {React.RefObject<HTMLElement | null>} element
    @param {{ draggable: string, filter: string, delay: number, on: boolean }} options
    @param {(from: number, to: number) => void} onMove */
export function useSortable(element, { draggable, filter, delay, on }, onMove) {
  const latestOnMove = useRef(onMove);
  useEffect(() => {
    latestOnMove.current = onMove;
  });
  useEffect(() => {
    if (!element.current || !on) return;
    const sortable = Sortable.create(element.current, {
      ...DRAGGING,
      draggable,
      filter,
      delay,
      onEnd(event) {
        const { item, from, oldIndex, newIndex, oldDraggableIndex, newDraggableIndex } = event;
        if (oldIndex === undefined || oldIndex === newIndex) return;
        from.removeChild(item);
        from.insertBefore(item, from.children[oldIndex] || null);
        latestOnMove.current(
          /** @type {number} */ (oldDraggableIndex),
          /** @type {number} */ (newDraggableIndex)
        );
      }
    });
    return () => sortable.destroy();
  }, [element, draggable, filter, delay, on]);
}

/** A copy of a list with one item moved. @template T @param {T[]} list @param {number} from @param {number} to */
export function moved(list, from, to) {
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}
