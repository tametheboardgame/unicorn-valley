import { WORLD } from '../../content/everhorn';
import { MUSIC_CATALOGUE } from '../../generated/worldAudioCatalogue';
import type { AudioSettings } from '../audio/AudioSettings';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';

const TOUCH_SETTINGS_QUERY =
  '(pointer: coarse) and (orientation: portrait) and (max-width: 1199px), (pointer: coarse) and (max-height: 480px)';
const touchSettingsMedia = globalThis.matchMedia?.(TOUCH_SETTINGS_QUERY);

export function usesTouchSettings(): boolean {
  return touchSettingsMedia?.matches === true;
}

export const SETTINGS_VOLUMES = [
  ['master', 'masterVolume', 'All sound level'],
  ['music', 'musicVolume', 'Music volume'],
  ['ambience', 'ambienceVolume', 'Ambience volume'],
  ['sfx', 'sfxVolume', 'Effects volume'],
  ['voice', 'voiceVolume', 'Voice volume'],
] as const;

interface TouchSettingsOptions<Kind extends string> {
  sections: readonly { title: string; kinds: readonly Kind[] }[];
  describe: (kind: Kind) => { label: string; enabled: boolean; available?: boolean };
  readAudio: () => AudioSettings;
  updateAudio: (patch: Partial<AudioSettings>) => void;
  activate: (kind: Kind) => void;
  selectSection: (index: number) => void;
  close: () => void;
}

export class TouchSettingsPanel<Kind extends string> {
  private readonly root = document.createElement('section');
  private readonly tabs: HTMLButtonElement[] = [];
  private readonly pages: HTMLElement[] = [];
  private readonly status = document.createElement('p');
  private readonly refreshControls: Array<(audio: AudioSettings) => void> = [];

  public constructor(private readonly options: TouchSettingsOptions<Kind>) {
    this.root.className = 'touch-settings';
    preventPhaserPointerInput(this.root);
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-labelledby', 'touch-settings-title');
    const header = document.createElement('header');
    const title = document.createElement('h1');
    title.id = 'touch-settings-title';
    title.textContent = `${WORLD} Settings`;
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'touch-settings-done';
    done.textContent = 'Done';
    done.addEventListener('click', options.close);
    header.append(title, done);

    const content = document.createElement('div');
    content.className = 'touch-settings-content';
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'Settings sections');
    options.sections.forEach((section, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = section.title;
      button.addEventListener('click', () => options.selectSection(index));
      nav.append(button);
      this.tabs.push(button);
      const group = document.createElement('section');
      if (section.kinds.some((kind) => kind === 'music-track'))
        group.classList.add('touch-settings-music-controls');
      for (const kind of section.kinds) group.append(this.createControl(kind));
      this.pages.push(group);
      content.append(group);
    });
    this.status.className = 'touch-settings-status';
    this.status.setAttribute('role', 'status');
    this.status.hidden = true;
    this.root.append(header, nav, content, this.status);
    (document.getElementById('game-shell') ?? document.body).append(this.root);
    touchSettingsMedia?.addEventListener('change', this.updateVisibility);
    this.updateVisibility();
    this.refresh();
  }

  public setSection(active: number): void {
    for (const [index, tab] of this.tabs.entries()) {
      tab.setAttribute('aria-pressed', String(index === active));
      this.pages[index].hidden = index !== active;
    }
  }

  public setStatus(message: string): void {
    this.status.textContent = message;
    this.status.hidden = !message;
  }

  public refresh(): void {
    const audio = this.options.readAudio();
    for (const refresh of this.refreshControls) refresh(audio);
  }

  public destroy(): void {
    touchSettingsMedia?.removeEventListener('change', this.updateVisibility);
    this.root.remove();
  }

  private readonly updateVisibility = (): void => {
    this.root.hidden = !usesTouchSettings();
  };

  private createControl(kind: Kind): HTMLElement {
    const volume = SETTINGS_VOLUMES.find(([id]) => kind === `${id}-volume`);
    if (volume) {
      const [, key, title] = volume;
      const input = document.createElement('input');
      input.type = 'range';
      input.min = '0';
      input.max = '1';
      input.step = '.01';
      input.addEventListener('input', () => this.options.updateAudio({ [key]: +input.value }));
      this.refreshControls.push((audio) => {
        input.value = String(audio[key]);
      });
      return this.createLabel(title, input);
    }
    if (kind === 'music-track') {
      const select = document.createElement('select');
      for (const track of MUSIC_CATALOGUE) {
        const title = track.path.slice(track.path.lastIndexOf('/') + 1, -4);
        select.add(new Option(title, track.id));
      }
      select.addEventListener('change', () =>
        this.options.updateAudio({ selectedMusicTrackId: select.value }),
      );
      const label = this.createLabel('Chosen music track', select);
      this.refreshControls.push((audio) => {
        label.hidden = audio.musicEnabled;
        select.value = audio.selectedMusicTrackId ?? MUSIC_CATALOGUE[0]?.id ?? '';
      });
      return label;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.addEventListener('click', () => this.options.activate(kind));
    this.refreshControls.push(() => {
      const presentation = this.options.describe(kind);
      button.textContent = presentation.label;
      button.disabled = presentation.available === false;
      button.classList.toggle('touch-setting-enabled', presentation.enabled);
    });
    return button;
  }

  private createLabel(
    title: string,
    control: HTMLInputElement | HTMLSelectElement,
  ): HTMLLabelElement {
    const label = document.createElement('label');
    label.append(title, control);
    return label;
  }
}
