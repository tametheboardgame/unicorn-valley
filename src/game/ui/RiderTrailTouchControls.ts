import '../../raceMobileControls.css';

export interface RiderTrailAction {
  name: string;
  label: string;
  press: () => void;
  release?: () => void;
}

export class RiderTrailTouchControls {
  private readonly shell = document.querySelector('#game-shell') ?? document.body;
  private readonly root = document.createElement('section');
  private releaseHeldAction: (() => void) | null = null;

  public constructor() {
    this.root.className = 'race-mobile-controls rider-trail-controls';
    this.root.setAttribute('aria-label', 'Trail controls');
    this.root.hidden = true;
    this.shell.append(this.root);
    globalThis.addEventListener('blur', this.release);
    globalThis.addEventListener('pagehide', this.release);
    document.addEventListener('visibilitychange', this.release);
  }

  public show(actions: readonly RiderTrailAction[]): void {
    this.release();
    this.root.replaceChildren(
      ...actions.map((action, index) => this.createButton(action, index === 0)),
    );
    this.root.hidden = actions.length === 0;
    this.shell.classList.toggle('rider-trail-controls-active', actions.length > 0);
  }

  public destroy(): void {
    this.show([]);
    this.root.remove();
    globalThis.removeEventListener('blur', this.release);
    globalThis.removeEventListener('pagehide', this.release);
    document.removeEventListener('visibilitychange', this.release);
  }

  private readonly release = (): void => {
    this.releaseHeldAction?.();
    this.releaseHeldAction = null;
  };

  private createButton(action: RiderTrailAction, primary: boolean): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'race-mobile-button';
    button.dataset.riderAction = action.name;
    button.classList.toggle('rider-trail-primary', primary);
    button.textContent = action.label;
    const release = action.release;
    if (!release) {
      button.addEventListener('click', action.press);
      return button;
    }

    const hold = (): void => {
      if (this.releaseHeldAction) return;
      this.releaseHeldAction = release;
      action.press();
    };
    button.classList.add('rider-trail-hold');
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      hold();
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'] as const) {
      button.addEventListener(event, this.release);
    }
    button.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        hold();
      }
    });
    button.addEventListener('keyup', (event) => {
      if (event.code === 'Space' || event.code === 'Enter') this.release();
    });
    return button;
  }
}
