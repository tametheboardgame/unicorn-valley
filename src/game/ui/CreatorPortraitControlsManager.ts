import Phaser from 'phaser';
import '../../creatorPortraitControls.css';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { RefreshThrottle } from '../performance/RefreshThrottle';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import {
  ACCESSORIES,
  BODY_COLOURS,
  EYE_COLOURS,
  HAIR_COLOURS,
  HORN_STYLES,
  MANE_STYLES,
  MARKINGS,
  MARKING_COLOURS,
  colourValue,
  isCustomColour,
  TAIL_STYLES,
  type UnicornAppearance,
} from '../player/UnicornAppearance';
import { CREATOR_CATEGORIES, type CreatorCategoryId } from './CreatorProgressiveModel';

const CREATOR_SCENE_KEY = 'UnicornCreatorScene';
const SYNC_INTERVAL_MS = 100;

type ColourKey = 'bodyColour' | 'eyeColour' | 'maneColour' | 'tailColour' | 'markingColour';
type CycleKey = 'maneStyle' | 'tailStyle' | 'hornStyle' | 'marking' | 'accessory';
type SectionKey = CreatorCategoryId;

interface ColourDefinition {
  key: ColourKey;
  label: string;
  section: SectionKey;
  choices: readonly { id: string; label: string; value: number }[];
}

interface CycleDefinition {
  key: CycleKey;
  label: string;
  section: SectionKey;
  choices: readonly { id: string; label: string }[];
  colourKey?: ColourKey;
}

interface DomColourChoice {
  definition: ColourDefinition;
  choiceId: string;
  button: HTMLButtonElement;
}

interface DomCycleRow {
  definition: CycleDefinition;
  choices: { id: string; button: HTMLButtonElement; art: HTMLElement }[];
  artSignature?: string;
}

const COMPONENT_SYMBOLS: Readonly<Record<CycleKey, Record<string, string>>> = {
  maneStyle: { soft: '〰', fluffy: '☁', swept: '◒', braid: '⛓', crest: '♒', cascade: '≋' },
  tailStyle: { swish: '〰', curl: '➰', ribbon: '◢', braid: '⛓', puff: '☁', plume: '≈' },
  hornStyle: { classic: '◭', spiral: '▱', short: '▴', star: '★', crystal: '♦', moon: '☾' },
  marking: { none: '—', star: '★', heart: '♥', moon: '☾', freckles: '⠿', sparkles: '✦' },
  accessory: {
    none: '—',
    flower: '✿',
    bow: '⋈',
    bell: '♢',
    crown: '♛',
    ribbon: '◇',
    scarf: '⌁',
    glasses: '☆',
  },
};

interface DomAction {
  objectName: string;
  labelName: string;
  button: HTMLButtonElement;
}

const COLOUR_DEFINITIONS: readonly ColourDefinition[] = [
  { key: 'bodyColour', label: 'Body', section: 'colours', choices: BODY_COLOURS },
  { key: 'eyeColour', label: 'Eyes', section: 'colours', choices: EYE_COLOURS },
  { key: 'maneColour', label: 'Mane colour', section: 'mane', choices: HAIR_COLOURS },
  { key: 'tailColour', label: 'Tail colour', section: 'tail', choices: HAIR_COLOURS },
  { key: 'markingColour', label: 'Marking colour', section: 'markings', choices: MARKING_COLOURS },
];

const CYCLE_DEFINITIONS: readonly CycleDefinition[] = [
  {
    key: 'maneStyle',
    label: 'Choose a mane',
    section: 'mane',
    choices: MANE_STYLES,
    colourKey: 'maneColour',
  },
  {
    key: 'tailStyle',
    label: 'Choose a tail',
    section: 'tail',
    choices: TAIL_STYLES,
    colourKey: 'tailColour',
  },
  { key: 'hornStyle', label: 'Choose a horn', section: 'horn', choices: HORN_STYLES },
  {
    key: 'marking',
    label: 'Choose a marking',
    section: 'markings',
    choices: MARKINGS,
    colourKey: 'markingColour',
  },
  { key: 'accessory', label: 'Choose an accessory', section: 'accessories', choices: ACCESSORIES },
];

const SECTION_LABELS = Object.fromEntries(
  CREATOR_CATEGORIES.map(({ id, label }) => [id, label]),
) as Readonly<Record<SectionKey, string>>;

const ACTION_DEFINITIONS = [
  ['creator-action-surprise', 'creator-action-surprise-label', false],
  ['creator-action-restore-saved', 'creator-action-restore-saved-label', false],
  ['creator-action-default', 'creator-action-default-label', false],
  ['creator-action-cancel', 'creator-action-cancel-label', false],
  ['creator-action-back', 'creator-action-back-label', false],
  ['creator-action-save-changes', 'creator-action-save-changes-label', true],
  ['creator-action-confirm-new', 'creator-action-confirm-new-label', true],
] as const;

function isVisible(object: Phaser.GameObjects.GameObject | null): boolean {
  return Boolean(object && 'visible' in object && object.visible);
}

function isEnabled(object: Phaser.GameObjects.GameObject | null): boolean {
  if (!object || !('input' in object)) {
    return false;
  }
  return Boolean(object.input?.enabled);
}

function colourCss(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

export class CreatorPortraitControlsManager {
  private readonly syncThrottle = new RefreshThrottle(SYNC_INTERVAL_MS);
  private readonly root: HTMLElement;
  private readonly heading: HTMLElement;
  private readonly portrait: HTMLCanvasElement;
  private readonly scroller: HTMLElement;
  private previewSource: HTMLCanvasElement | null = null;
  private previewRevision = -1;
  private readonly status: HTMLElement;
  private readonly nameInput: HTMLInputElement;
  private readonly sectionButtons = new Map<SectionKey, HTMLButtonElement>();
  private readonly sectionPanels = new Map<SectionKey, HTMLElement>();
  private readonly colourChoices: DomColourChoice[] = [];
  private readonly customColours: { definition: ColourDefinition; input: HTMLInputElement }[] = [];
  private markingPalette?: HTMLFieldSetElement;
  private readonly cycleRows: DomCycleRow[] = [];
  private readonly actions: DomAction[] = [];
  private activeSection: SectionKey = 'colours';

  public constructor(private readonly game: Phaser.Game) {
    this.root = document.createElement('section');
    this.root.className = 'creator-portrait-controls';
    this.root.dataset.creatorPortraitControls = 'true';
    this.root.setAttribute('aria-label', 'Unicorn creator controls');

    this.heading = document.createElement('h1');
    this.heading.className = 'creator-portrait-heading';
    this.heading.textContent = 'Make Your Unicorn';
    this.root.append(this.heading);

    this.portrait = document.createElement('canvas');
    this.portrait.className = 'creator-portrait-preview';
    this.portrait.setAttribute('role', 'img');
    this.portrait.setAttribute('aria-label', 'Live preview of your unicorn');
    this.root.append(this.portrait);

    this.scroller = document.createElement('div');
    this.scroller.className = 'creator-portrait-scroll';
    const nameGroup = document.createElement('label');
    nameGroup.className = 'creator-portrait-name-group';
    const nameLabel = document.createElement('span');
    nameLabel.textContent = '✎ Change name';
    this.nameInput = document.createElement('input');
    this.nameInput.className = 'creator-portrait-name-input';
    this.nameInput.maxLength = 16;
    this.nameInput.autocomplete = 'off';
    this.nameInput.spellcheck = false;
    this.nameInput.setAttribute('aria-label', 'Your unicorn name');
    this.nameInput.addEventListener('input', () => this.copyNameToScene());
    nameGroup.append(nameLabel, this.nameInput);

    const sectionTabs = document.createElement('div');
    sectionTabs.className = 'creator-portrait-tabs';
    sectionTabs.setAttribute('role', 'group');
    sectionTabs.setAttribute('aria-label', 'Customisation sections');
    for (const key of CREATOR_CATEGORIES.map(({ id }) => id)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'creator-portrait-tab';
      button.textContent = SECTION_LABELS[key];
      button.dataset.creatorSection = key;
      button.addEventListener('click', () => this.showSection(key));
      this.sectionButtons.set(key, button);
      sectionTabs.append(button);
    }
    this.root.append(sectionTabs);

    for (const key of CREATOR_CATEGORIES.map(({ id }) => id)) {
      const panel = document.createElement('div');
      panel.className = 'creator-portrait-section';
      panel.dataset.creatorSectionPanel = key;
      panel.setAttribute('aria-label', SECTION_LABELS[key]);
      this.sectionPanels.set(key, panel);
      if (key === 'colours') panel.append(nameGroup);
      this.scroller.append(panel);
    }

    for (const definition of CYCLE_DEFINITIONS) {
      this.createCycleRow(definition);
    }
    for (const definition of COLOUR_DEFINITIONS) {
      this.createColourRow(definition);
    }
    this.root.append(this.scroller);

    this.status = document.createElement('p');
    this.status.className = 'creator-portrait-status';
    this.status.setAttribute('aria-live', 'polite');
    this.root.append(this.status);

    const actions = document.createElement('div');
    actions.className = 'creator-portrait-actions';
    for (const [objectName, labelName, primary] of ACTION_DEFINITIONS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `creator-portrait-action${primary ? ' creator-portrait-primary' : ''}`;
      button.dataset.creatorAction = objectName;
      button.addEventListener('click', () => this.activate(objectName));
      actions.append(button);
      this.actions.push({ objectName, labelName, button });
    }
    this.root.append(actions);

    this.showSection(this.activeSection);
    this.game.events.on(Phaser.Core.Events.POST_STEP, this.update, this);
  }

  private createColourRow(definition: ColourDefinition): void {
    const panel = this.sectionPanels.get(definition.section);
    if (!panel) {
      return;
    }

    const row = document.createElement('fieldset');
    row.className = 'creator-portrait-colour-row';
    if (definition.key === 'markingColour') this.markingPalette = row;
    const legend = document.createElement('legend');
    legend.textContent = definition.label;
    row.append(legend);

    const choices = document.createElement('div');
    choices.className = 'creator-portrait-swatches';
    for (const choice of definition.choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'creator-portrait-swatch';
      button.dataset.creatorChoice = `${definition.key}:${choice.id}`;
      button.setAttribute('aria-label', `${definition.label}: ${choice.label}`);
      button.style.setProperty('--creator-swatch', colourCss(choice.value));

      const dot = document.createElement('span');
      dot.className = 'creator-portrait-swatch-dot';
      const text = document.createElement('span');
      text.textContent = choice.label;
      button.append(dot, text);
      button.addEventListener('click', () => this.selectChoice(definition.key, choice.id));
      choices.append(button);
      this.colourChoices.push({ definition, choiceId: choice.id, button });
    }
    row.append(choices);
    const custom = document.createElement('label');
    custom.className = 'creator-portrait-custom-colour';
    custom.textContent = 'Custom colour';
    const input = document.createElement('input');
    input.type = 'color';
    input.dataset.creatorCustomColour = definition.key;
    input.setAttribute('aria-label', `Custom ${definition.label.toLowerCase()}`);
    input.addEventListener('change', () => this.selectChoice(definition.key, input.value));
    custom.append(input);
    row.append(custom);
    this.customColours.push({ definition, input });
    panel.append(row);
  }

  private createCycleRow(definition: CycleDefinition): void {
    const panel = this.sectionPanels.get(definition.section);
    if (!panel) {
      return;
    }

    const row = document.createElement('div');
    row.className = 'creator-portrait-cycle-row';
    const label = document.createElement('span');
    label.className = 'creator-portrait-cycle-label';
    label.textContent = definition.label;

    const controls = document.createElement('div');
    controls.className = 'creator-portrait-style-cards';
    const choices = definition.choices.map((choice) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'creator-portrait-style-card';
      button.dataset.creatorComponent = definition.key;
      button.dataset.creatorComponentId = choice.id;
      const art = document.createElement('span');
      art.className = 'creator-portrait-component-art';
      art.setAttribute('aria-hidden', 'true');
      art.textContent = COMPONENT_SYMBOLS[definition.key][choice.id] ?? '✦';
      const text = document.createElement('span');
      text.textContent = choice.label;
      button.append(art, text);
      button.addEventListener('click', () => this.selectChoice(definition.key, choice.id));
      controls.append(button);
      return { id: choice.id, button, art };
    });
    row.append(label, controls);
    panel.append(row);
    this.cycleRows.push({ definition, choices });
  }

  private update(): void {
    if (!this.syncThrottle.shouldRun(this.game.loop.time)) {
      return;
    }
    this.sync();
  }

  private sync(): void {
    const scene = this.activeScene();
    if (!scene) {
      this.root.remove();
      return;
    }

    if (!this.root.isConnected) {
      (document.querySelector('#game-shell') ?? document.body).append(this.root);
    }
    this.refreshPreview(scene);
    if (this.markingPalette) {
      this.markingPalette.hidden = this.choiceSelected(scene, 'marking', 'none');
    }

    const heading = scene.children.getByName('creator-heading');
    if (heading instanceof Phaser.GameObjects.Text) {
      this.heading.textContent = heading.text;
    }
    const status = scene.children.getByName('creator-status');
    if (status instanceof Phaser.GameObjects.Text) {
      if (this.status.textContent !== status.text) this.status.textContent = status.text;
      this.status.hidden = !status.text;
    }

    const sceneNameInput = this.sceneNameInput();
    if (sceneNameInput && document.activeElement !== this.nameInput) {
      this.nameInput.value = sceneNameInput.value;
    }

    for (const { definition, choiceId, button } of this.colourChoices) {
      const selected = this.choiceSelected(scene, definition.key, choiceId);
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
      button.disabled = false;
    }

    for (const { definition, input } of this.customColours) {
      const value = (
        scene as Phaser.Scene & { creatorValue?: (key: ColourKey) => string }
      ).creatorValue?.(definition.key);
      if (document.activeElement !== input) {
        input.value = colourCss(colourValue(definition.choices, value));
      }
      input.classList.toggle('is-selected', isCustomColour(value));
    }

    for (const row of this.cycleRows) {
      const { definition, choices } = row;
      if (definition.section === this.activeSection) this.refreshArtwork(scene, row);
      for (const choice of choices) {
        const selected =
          (
            scene as Phaser.Scene & {
              creatorChoiceSelected?: (key: CycleKey, value: string) => boolean;
            }
          ).creatorChoiceSelected?.(definition.key, choice.id) ?? false;
        choice.button.setAttribute('aria-pressed', String(selected));
      }
    }

    for (const action of this.actions) {
      const target = scene.children.getByName(action.objectName);
      const label = scene.children.getByName(action.labelName);
      action.button.hidden = !isVisible(target);
      action.button.disabled = !isEnabled(target);
      if (label instanceof Phaser.GameObjects.Text) {
        action.button.textContent = label.text;
      }
    }
  }

  private refreshPreview(scene: Phaser.Scene): void {
    const owner = scene as Phaser.Scene & {
      creatorPortraitPreview?: () => { source: HTMLCanvasElement; revision: number } | null;
    };
    const frame = owner.creatorPortraitPreview?.();
    this.root.classList.toggle('has-painted-preview', Boolean(frame));
    this.portrait.hidden = !frame;
    if (
      !frame ||
      (frame.source === this.previewSource && frame.revision === this.previewRevision)
    ) {
      return;
    }

    const { source, revision } = frame;
    this.previewSource = source;
    this.previewRevision = revision;
    this.portrait.width = source.width;
    this.portrait.height = source.height;
    this.portrait.getContext('2d')?.drawImage(source, 0, 0);
  }

  private refreshArtwork(scene: Phaser.Scene, row: DomCycleRow): void {
    const painter = getPaintedUnicornArt(scene);
    const owner = scene as Phaser.Scene & { creatorValue?: (key: ColourKey) => string };
    const { colourKey } = row.definition;
    const colour = colourKey ? owner.creatorValue?.(colourKey) : undefined;
    const coat = row.definition.key === 'marking' ? owner.creatorValue?.('bodyColour') : undefined;
    const signature = `${Boolean(painter)}:${colour ?? ''}:${coat ?? ''}`;
    if (row.artSignature === signature) return;
    row.artSignature = signature;
    for (const { id, art } of row.choices) {
      if (coat && id !== 'none') {
        art.style.backgroundColor = colourCss(colourValue(BODY_COLOURS, coat));
      }
      const canvas = painter?.createPaintedComponent(scene, row.definition.key, id, colour);
      if (canvas) {
        const image = document.createElement('img');
        image.alt = '';
        image.src = canvas.toDataURL();
        art.replaceChildren(image);
      } else {
        art.textContent = COMPONENT_SYMBOLS[row.definition.key][id] ?? '✦';
        if (colourKey === 'markingColour' && id !== 'none' && colour !== 'classic') {
          art.style.color = colourCss(colourValue(MARKING_COLOURS, colour));
        } else {
          art.style.removeProperty('color');
        }
      }
    }
  }

  private choiceSelected(
    scene: Phaser.Scene,
    key: keyof UnicornAppearance,
    value: string,
  ): boolean {
    const owner = scene as Phaser.Scene & {
      creatorChoiceSelected?: (key: keyof UnicornAppearance, value: string) => boolean;
    };
    return owner.creatorChoiceSelected?.(key, value) ?? false;
  }

  private showSection(section: SectionKey): void {
    this.activeSection = section;
    this.scroller.scrollTop = 0;
    for (const [key, button] of this.sectionButtons) {
      const selected = key === section;
      button.setAttribute('aria-pressed', String(selected));
      button.classList.toggle('is-selected', selected);
    }
    for (const [key, panel] of this.sectionPanels) {
      panel.hidden = key !== section;
    }
    this.sync();
  }

  private selectChoice(key: keyof UnicornAppearance, value: string): void {
    const scene = this.activeScene() as
      | (Phaser.Scene & {
          creatorSelect?: (key: keyof UnicornAppearance, value: string) => void;
        })
      | null;
    scene?.creatorSelect?.(key, value);
    this.sync();
  }

  private copyNameToScene(): void {
    const input = this.sceneNameInput();
    if (input) {
      input.value = this.nameInput.value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  private sceneNameInput(): HTMLInputElement | null {
    return document.querySelector<HTMLInputElement>('#game-container .unicorn-name-input');
  }

  private activeScene(): Phaser.Scene | null {
    return (
      this.game.scene.getScenes(true).find((scene) => scene.scene.key === CREATOR_SCENE_KEY) ?? null
    );
  }

  private activate(objectName: string): void {
    const scene = this.activeScene();
    const target = scene?.children.getByName(objectName);
    if (!scene || !target || !isVisible(target) || !isEnabled(target)) {
      return;
    }

    // The user action must never be blocked by browser media initialisation. WebKit can
    // stall while creating/resuming WebAudio, so perform the real Phaser action and UI
    // synchronisation first, then attempt audio unlock within the same activation callback.
    target.emit('pointerdown');
    this.sync();
    void getVerticalSliceAudio().unlock();
  }
}

let manager: CreatorPortraitControlsManager | null = null;

export function getCreatorPortraitControlsManager(
  game: Phaser.Game,
): CreatorPortraitControlsManager {
  manager ??= new CreatorPortraitControlsManager(game);
  return manager;
}
