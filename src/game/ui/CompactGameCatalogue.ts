import { WORLD } from '../../content/everhorn';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';
import type { MiniGameDefinition, MiniGameVariantDefinition } from '../minigames/MiniGameCatalogue';

interface CatalogueView {
  games: readonly MiniGameDefinition[];
  game: MiniGameDefinition;
  variants: readonly MiniGameVariantDefinition[];
  variant: MiniGameVariantDefinition | undefined;
  status: string;
  busy: boolean;
}

interface Actions {
  game: (index: number) => void;
  variant: (index: number) => void;
  play: () => void;
  home: () => void;
}

export class CompactGameCatalogue {
  private readonly root = document.createElement('section');
  private readonly heading = document.createElement('h1');
  private readonly navigation = document.createElement('button');
  private readonly content = document.createElement('div');
  private readonly controlObserver?: ResizeObserver;
  private hasGameOpen = false;
  private view: CatalogueView | null = null;

  public constructor(private readonly actions: Actions) {
    this.root.className = 'compact-game-catalogue';
    preventPhaserPointerInput(this.root);
    this.root.setAttribute('aria-label', 'Just Games');
    this.navigation.type = 'button';
    this.navigation.onclick = () => {
      if (!this.goBack()) actions.home();
    };
    const header = document.createElement('header');
    header.append(this.navigation, this.heading);
    this.content.className = 'compact-game-content';
    this.root.append(header, this.content);
    const shell = document.getElementById('game-shell') ?? document.body;
    shell.append(this.root);
    const controls = shell.querySelector('.global-game-controls');
    if (controls) {
      // Fullscreen availability changes the live width. Include the safe-area
      // inset and remeasure on rotation, without doing layout work each frame.
      const reserve = () => {
        const inset = shell.getBoundingClientRect().right - controls.getBoundingClientRect().left;
        this.root.style.setProperty('--controls-inset', Math.max(0, Math.ceil(inset)) + 'px');
      };
      reserve();
      this.controlObserver = new ResizeObserver(reserve);
      this.controlObserver.observe(shell);
      this.controlObserver.observe(controls);
    }
  }

  public render(view: CatalogueView): void {
    this.view = view;
    this.renderCurrent();
  }

  public setActive(active: boolean): void {
    this.root.hidden = !active;
  }

  public goBack(): boolean {
    if (!this.hasGameOpen || this.root.getClientRects().length === 0 || this.view?.busy)
      return false;
    this.hasGameOpen = false;
    this.renderCurrent();
    // The variant buttons were removed. Leaving focus on the body would let
    // the scene interpret the next Enter as Play instead of opening details.
    if (this.view) {
      const card = CSS.escape(`just-games-card:${this.view.game.id}`);
      this.content.querySelector<HTMLButtonElement>(`[data-just-games-action="${card}"]`)?.focus();
    }
    return true;
  }

  public destroy(): void {
    this.controlObserver?.disconnect();
    this.root.remove();
  }

  private renderCurrent(): void {
    const view = this.view;
    if (!view) return;
    this.heading.textContent = this.hasGameOpen ? view.game.title : `${WORLD} · Just Games`;
    this.navigation.textContent = this.hasGameOpen ? '← Games' : '← Home';
    this.navigation.dataset.justGamesAction = 'just-games-back';
    this.navigation.disabled = view.busy;
    const focused =
      document.activeElement instanceof HTMLButtonElement &&
      this.content.contains(document.activeElement)
        ? document.activeElement.dataset.justGamesAction
        : undefined;
    const grid = document.createElement('div');
    grid.className = 'compact-game-grid';
    if (!this.hasGameOpen) {
      view.games.forEach((game, index) => {
        grid.append(
          this.button(game.title, `just-games-card:${game.id}`, () => {
            this.hasGameOpen = true;
            this.actions.game(index);
            this.renderCurrent();
            this.navigation.focus();
          }),
        );
      });
      this.content.replaceChildren(grid);
      return;
    }

    const description = document.createElement('p');
    description.textContent = view.game.description;
    view.variants.forEach((variant, index) => {
      const button = this.button(variant.title, `just-games-variant:${variant.id}`, () => {
        this.actions.variant(index);
      });
      button.setAttribute('aria-pressed', String(view.variant?.id === variant.id));
      button.disabled = view.busy;
      grid.append(button);
    });
    const play = this.button(view.busy ? 'Opening…' : 'Play', 'just-games-play', this.actions.play);
    play.className = 'compact-game-play';
    play.disabled = view.busy;
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    status.hidden = !view.status;
    status.textContent = view.status;
    this.content.replaceChildren(description, grid, play, status);
    if (focused)
      this.content
        .querySelector<HTMLButtonElement>(`[data-just-games-action="${CSS.escape(focused)}"]`)
        ?.focus({ preventScroll: true });
  }

  private button(text: string, id: string, activate: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.dataset.justGamesAction = id;
    button.addEventListener('click', activate);
    return button;
  }
}
