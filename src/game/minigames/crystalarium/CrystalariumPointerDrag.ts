import { createCrystalArtElement } from './CrystalariumCrystalArt';
import { combineCrystalPieces, type CrystalPiece } from './CrystalariumOpeningRules';

export interface CrystalariumDragActions {
  move(source: number, target: number): void;
  shelve(source: number, targetSlot?: number): void;
  wash(source: number): void;
  restore(source: number, target: number): void;
  tapShelf(source: number): void;
  rearrange(source: number, target: number): void;
  invalid(): void;
  /** Advance the first lesson when a real drag begins, without replacing its source. */
  start?(origin: { kind: 'cell' | 'shelf'; index: number }): boolean;
  /** Restore Pick up guidance after an incomplete first-lesson drag. */
  cancel?(origin: { kind: 'cell' | 'shelf'; index: number }): void;
}
type Origin = { kind: 'cell' | 'shelf'; index: number; piece: CrystalPiece };
interface CurrentDrag {
  pointerId: number;
  origin: Origin;
  x: number;
  y: number;
  dragging: boolean;
  advancedLesson: boolean;
  ghost: HTMLElement | null;
}

/** DOM pointer handling is deliberately presentation-only: rules and saves stay in FullMode. */
export class CrystalariumPointerDrag {
  private current: CurrentDrag | null = null;
  private lastDropAt = 0;
  private lastShelfTapAt = 0;
  private lastShelfTapIndex = -1;

  public constructor(
    private readonly root: HTMLElement,
    private readonly actions: CrystalariumDragActions,
    private readonly getPiece: (origin: {
      kind: 'cell' | 'shelf';
      index: number;
    }) => CrystalPiece | null,
    private readonly createHeldArt: (piece: CrystalPiece) => Element = createCrystalArtElement,
  ) {
    root.addEventListener('pointerdown', this.onDown);
    // Capture movement and release anywhere in the document, even when a
    // finger leaves the board or crosses an overlay. Preserve native taps.
    document.addEventListener('pointermove', this.onMove, true);
    document.addEventListener('pointerup', this.onUp, true);
    document.addEventListener('pointercancel', this.onCancel, true);
    root.addEventListener('click', this.onClickCapture, true);
  }

  private readonly onClickCapture = (event: MouseEvent): void => {
    // The pointer-up already restored an occupied Storage slot. Ignore only
    // the synthetic follow-up click for that exact slot, not other controls.
    const tappedShelf =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-crystalarium-action^="shelf-"]')
        : null;
    if (
      tappedShelf &&
      Date.now() - this.lastShelfTapAt < 500 &&
      Number(tappedShelf.dataset.crystalariumAction?.slice(6)) === this.lastShelfTapIndex
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (Date.now() - this.lastDropAt > 250) return;
    // A drag may generate a synthetic click on the board/drop source. Never
    // swallow a subsequent genuine tap on a stored crystal or the close cross.
    if (event.target instanceof Element && event.target.closest('.crystalarium-live-storage')) {
      return;
    }
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  private readonly onDown = (event: PointerEvent): void => {
    if (
      this.current ||
      !event.isPrimary ||
      (event.pointerType === 'mouse' && event.button !== 0) ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const cell = event.target.closest<HTMLElement>('[data-crystalarium-cell]');
    const shelf = event.target.closest<HTMLElement>('[data-crystalarium-action^="shelf-"]');
    const origin = cell
      ? { kind: 'cell' as const, index: Number(cell.dataset.crystalariumCell) }
      : shelf
        ? { kind: 'shelf' as const, index: Number(shelf.dataset.crystalariumAction?.slice(6)) }
        : null;
    if (!origin) return;
    // A new gesture must never inherit the synthetic-click guard from an
    // earlier same-slot drag. Native taps are handled by the button itself.
    this.lastShelfTapAt = 0;
    this.lastShelfTapIndex = -1;
    const piece = this.getPiece(origin);
    if (!piece) return;
    this.current = {
      pointerId: event.pointerId,
      origin: { ...origin, piece },
      x: event.clientX,
      y: event.clientY,
      dragging: false,
      advancedLesson: false,
      ghost: null,
    };
  };

  private readonly onMove = (event: PointerEvent): void => {
    const current = this.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    // Shelf tap activation tolerates 12px of movement. Start a genuine drag
    // above that threshold so the same gesture cannot also return the crystal.
    if (!current.dragging && Math.hypot(dx, dy) < (current.origin.kind === 'shelf' ? 13 : 10)) {
      return;
    }
    if (!current.dragging) {
      current.dragging = true;
      // A plain tap must complete as a native button click; only a genuine
      // drag captures the pointer. Capturing every tap can swallow its click.
      const source = this.root.querySelector<HTMLElement>(
        current.origin.kind === 'cell'
          ? '[data-crystalarium-cell="' + current.origin.index + '"]'
          : '[data-crystalarium-action="shelf-' + current.origin.index + '"]',
      );
      source?.setPointerCapture(event.pointerId);
      const ghost = document.createElement('div');
      ghost.className = 'crystalarium-drag-ghost';
      ghost.append(this.createHeldArt(current.origin.piece));
      document.body.append(ghost);
      current.ghost = ghost;
      this.root.classList.add('is-dragging-crystal');
      this.showDropTargets(current.origin);
      // The captured source cell must stay in the DOM until pointer-up.
      current.advancedLesson = this.actions.start?.(current.origin) === true;
    }
    event.preventDefault();
    current.ghost?.style.setProperty('left', event.clientX + 'px');
    current.ghost?.style.setProperty('top', event.clientY + 'px');
    this.showHoveredTarget(event.clientX, event.clientY);
  };

  private readonly onUp = (event: PointerEvent): void => {
    const current = this.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.dragging) {
      // Leave an ordinary Storage tap to the native button click. Running the
      // action on pointer-up redraws and replaces its button before click,
      // which can drop a return or immediately cancel a rearrangement choice.
      // Unlike a drag, this path has not captured the pointer.
      this.clear();
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const target = document.elementFromPoint(event.clientX, event.clientY);
    const cell = target?.closest<HTMLElement>('[data-crystalarium-cell]');
    const shelf = target?.closest<HTMLElement>('[data-crystalarium-action^="shelf-"]');
    const storageDock = target?.closest<HTMLElement>('[data-crystalarium-storage-drop]');
    const boardReturn = target?.closest<HTMLElement>('[data-crystalarium-board-return]');
    const wash = target?.closest<HTMLElement>(
      '[data-crystalarium-action="wash"], [data-crystalarium-action="wash-dock"]',
    );
    this.lastDropAt = Date.now();
    this.clear();
    // Releasing off another socket cancels this tutorial lift without a save.
    if (
      current.advancedLesson &&
      (!cell ||
        (cell instanceof HTMLButtonElement && cell.disabled) ||
        Number(cell.dataset.crystalariumCell) === current.origin.index)
    ) {
      this.actions.cancel?.(current.origin);
      return;
    }
    if (current.origin.kind === 'cell') {
      if (cell && Number(cell.dataset.crystalariumCell) !== current.origin.index) {
        this.actions.move(current.origin.index, Number(cell.dataset.crystalariumCell));
      } else if (shelf || storageDock) {
        this.actions.shelve(
          current.origin.index,
          shelf ? Number(shelf.dataset.crystalariumAction?.slice(6)) : undefined,
        );
      } else if (wash) {
        this.actions.wash(current.origin.index);
      } else {
        this.actions.invalid();
      }
    } else if (cell) {
      this.actions.restore(current.origin.index, Number(cell.dataset.crystalariumCell));
    } else if (boardReturn) {
      this.actions.tapShelf(current.origin.index);
    } else if (
      shelf &&
      Number(shelf.dataset.crystalariumAction?.slice(6)) === current.origin.index
    ) {
      // Small touch movement inside the same slot is still one tap.
      this.lastShelfTapAt = Date.now();
      this.lastShelfTapIndex = current.origin.index;
      this.actions.tapShelf(current.origin.index);
    } else if (shelf) {
      this.actions.rearrange(
        current.origin.index,
        Number(shelf.dataset.crystalariumAction?.slice(6)),
      );
    } else {
      this.actions.invalid();
    }
  };

  private readonly onCancel = (): void => {
    const current = this.current;
    this.clear();
    if (current?.advancedLesson) this.actions.cancel?.(current.origin);
  };

  /** Preview legal destinations without mutating the controller or saved state. */
  private showDropTargets(origin: Origin): void {
    for (const cell of this.root.querySelectorAll<HTMLElement>('[data-crystalarium-cell]')) {
      const index = Number(cell.dataset.crystalariumCell);
      const other = this.getPiece({ kind: 'cell', index });
      const valid =
        (origin.kind !== 'cell' || index !== origin.index) &&
        (!other || (origin.kind === 'cell' && combineCrystalPieces(origin.piece, other) !== null));
      cell.dataset.crystalariumDrop =
        origin.kind === 'cell' && index === origin.index ? 'origin' : valid ? 'valid' : 'blocked';
    }
    const shelfCount = Number(this.root.dataset.crystalariumShelfCapacity) || 4;
    const shelfFull = Array.from({ length: shelfCount }, (_, index) =>
      this.getPiece({ kind: 'shelf', index }),
    ).every(Boolean);
    for (const shelf of this.root.querySelectorAll<HTMLElement>(
      '[data-crystalarium-action^="shelf-"]',
    )) {
      const slot = Number(shelf.dataset.crystalariumAction?.slice(6));
      const occupied = this.getPiece({ kind: 'shelf', index: slot });
      shelf.dataset.crystalariumDrop =
        origin.kind === 'shelf'
          ? slot !== origin.index
            ? 'valid'
            : 'origin'
          : !occupied
            ? 'valid'
            : 'blocked';
    }
    for (const storageDock of this.root.querySelectorAll<HTMLElement>(
      '[data-crystalarium-storage-drop]',
    )) {
      storageDock.dataset.crystalariumDrop =
        origin.kind === 'cell' && !shelfFull ? 'valid' : 'blocked';
    }
    for (const boardReturn of this.root.querySelectorAll<HTMLElement>(
      '[data-crystalarium-board-return]',
    )) {
      boardReturn.dataset.crystalariumDrop = origin.kind === 'shelf' ? 'valid' : 'blocked';
    }
    for (const wash of this.root.querySelectorAll<HTMLElement>(
      '[data-crystalarium-action="wash"], [data-crystalarium-action="wash-dock"]',
    )) {
      wash.dataset.crystalariumDrop = origin.kind === 'cell' ? 'valid' : 'blocked';
    }
  }

  private showHoveredTarget(x: number, y: number): void {
    for (const previous of this.root.querySelectorAll<HTMLElement>('[data-crystalarium-over]')) {
      delete previous.dataset.crystalariumOver;
    }
    const target = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>('[data-crystalarium-drop]');
    if (target && this.root.contains(target)) {
      target.dataset.crystalariumOver = 'true';
    }
  }

  private clear(): void {
    this.current?.ghost?.remove();
    this.current = null;
    this.root.classList.remove('is-dragging-crystal');
    for (const target of this.root.querySelectorAll<HTMLElement>('[data-crystalarium-drop]')) {
      delete target.dataset.crystalariumDrop;
      delete target.dataset.crystalariumOver;
    }
  }

  /** A redraw, resize or orientation change invalidates an in-flight gesture. */
  public cancelActiveGesture(): void {
    this.clear();
  }

  public destroy(): void {
    this.clear();
    this.root.removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('pointermove', this.onMove, true);
    document.removeEventListener('pointerup', this.onUp, true);
    document.removeEventListener('pointercancel', this.onCancel, true);
    this.root.removeEventListener('click', this.onClickCapture, true);
  }
}
