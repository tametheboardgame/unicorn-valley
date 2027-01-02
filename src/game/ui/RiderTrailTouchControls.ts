import '../../raceMobileControls.css';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';

export interface RiderTrailAction {
  name: string;
  label: string;
  press: () => void;
  release?: () => void;
}

export class RiderTrailTouchControls {
  private readonly shell = document.querySelector('#game-shell') ?? document.body;
  private readonly root = document.createElement('section');
  private readonly snack = document.createElement('span');
  private releaseHeldAction: (() => void) | null = null;

  public constructor() {
    this.root.className = 'race-mobile-controls rider-trail-controls';
    this.root.setAttribute('aria-label', 'Trail controls');
    this.root.hidden = true;
    this.snack.className = 'race-mobile-snack rider-trail-snack';
    this.snack.hidden = true;
    preventPhaserPointerInput(this.root);
    this.shell.append(this.root);
    globalThis.addEventListener('blur', this.release);
    globalThis.addEventListener('pagehide', this.release);
    document.addEventListener('visibilitychange', this.release);
  }

  public show(actions: readonly RiderTrailAction[]): void {
    this.render(
      actions.map((action, index) => this.createButton(action, index === 0)),
      false,
    );
  }

  public showRiding(
    steering: readonly RiderTrailAction[],
    stance: readonly RiderTrailAction[],
    leave: RiderTrailAction,
  ): void {
    const back = this.createButton(leave);
    back.classList.add('rider-trail-back');
    back.setAttribute('aria-label', leave.label);
    back.textContent = '← Back';
    this.render(
      [back, this.createPad('Steer', steering), this.createPad('Jump and duck', stance)],
      true,
    );
  }

  private render(controls: readonly HTMLElement[], riding: boolean): void {
    this.release();
    this.root.replaceChildren(...controls, this.snack);
    this.root.classList.toggle('is-riding', riding);
    this.root.hidden = controls.length === 0;
    this.shell.classList.toggle('rider-trail-controls-active', controls.length > 0);
  }

  public setSnackSeconds(seconds: number): void {
    this.snack.hidden = !seconds;
    const label = `Snack ${seconds}s · No speed boost`;
    if (this.snack.textContent !== label) this.snack.textContent = label;
  }

  private createPad(label: string, actions: readonly RiderTrailAction[]): HTMLElement {
    const pad = document.createElement('div');
    pad.className = 'rider-trail-pad';
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', label);
    pad.append(
      ...actions.map((action) => this.createButton(action, action.name === 'rider-jump', true)),
    );
    return pad;
  }

  public destroy(): void {
    this.show([]);
    this.root.remove();
    globalThis.removeEventListener('blur', this.release);
    globalThis.removeEventListener('pagehide', this.release);
    document.removeEventListener('visibilitychange', this.release);
  }

  private readonly release = (): void => {
    const release = this.releaseHeldAction;
    this.releaseHeldAction = null;
    release?.();
  };

  private createButton(
    action: RiderTrailAction,
    primary = false,
    rideInput = false,
  ): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'race-mobile-button';
    button.dataset.riderAction = action.name;
    button.classList.toggle('rider-trail-primary', primary);
    button.textContent = action.label;
    if (!rideInput) {
      button.addEventListener('click', action.press);
      return button;
    }

    for (const type of ['keydown', 'keyup'] as const) {
      button.addEventListener(type, (event) => {
        if (event.code === 'Space' || event.code === 'Enter') event.stopPropagation();
      });
    }
    const release = action.release;
    if (!release) {
      button.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        action.press();
      });
      button.addEventListener('click', (event) => {
        if (event.detail === 0) action.press();
      });
      return button;
    }

    const holdLabel = document.createElement('span');
    holdLabel.className = 'rider-trail-hold-label';
    holdLabel.textContent = 'Hold';
    button.setAttribute('aria-label', 'Hold to duck');
    button.append(holdLabel);

    let heldBy: number | 'Space' | 'Enter' | null = null;
    const hold = (source: NonNullable<typeof heldBy>): void => {
      if (this.releaseHeldAction) return;
      heldBy = source;
      this.releaseHeldAction = () => {
        const holder = heldBy;
        heldBy = null;
        if (typeof holder === 'number' && button.hasPointerCapture(holder)) {
          button.releasePointerCapture(holder);
        }
        button.classList.remove('is-active');
        release();
      };
      button.classList.add('is-active');
      action.press();
    };
    button.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || this.releaseHeldAction) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      hold(event.pointerId);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(type, (event) => {
        if (heldBy === event.pointerId) this.release();
      });
    }
    button.addEventListener('blur', () => {
      if (typeof heldBy === 'string') this.release();
    });
    button.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault();
        hold(event.code);
      }
    });
    button.addEventListener('keyup', (event) => {
      if (heldBy === event.code) this.release();
    });
    return button;
  }
}
