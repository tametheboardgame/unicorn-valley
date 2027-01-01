import Phaser from 'phaser';
import { WORLD } from '../../content/everhorn';
import {
  type AccessibilitySettings,
  getBrowserAccessibilitySettingsStore,
} from '../accessibility/AccessibilitySettings';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { getBrowserMagicalWeatherService } from '../atmosphere/MagicalWeatherService';
import { getVerticalSliceAudio } from '../audio/VerticalSliceAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { closeExplorationModal } from '../interaction/InteractionModalState';
import { getBrowserSaveService } from '../save/browserSaveService';
import { describeGameSetting, type GameSettingKind } from '../settings/GameSettingsModel';
import { openAdventureTransfer } from '../ui/AdventureTransferDialog';
import { MUSIC_SETTINGS_LAYOUT } from '../ui/MusicSettingsLayout';
import { TouchSettingsPanel, usesTouchSettings } from '../ui/TouchSettingsPanel';
import { drawEnamel, ENAMEL_INK, ENAMEL_SOFT_INK } from '../ui/UiEnamel';
import { createUiActionHitTarget } from '../ui/UiPrimitives';
import { UI_FONT } from '../ui/uiTheme';

interface SettingsSceneData {
  returnScene?: string;
}

type AudioControlKind =
  | 'master-volume'
  | 'music-track'
  | 'music-volume'
  | 'ambience-volume'
  | 'sfx-volume'
  | 'voice-volume';

type SettingsRowKind =
  | GameSettingKind
  | AudioControlKind
  | 'voice'
  | 'bag-animation'
  | 'time-of-day'
  | 'weather'
  | 'transfer';

const SECTIONS: readonly { id: string; title: string; kinds: readonly SettingsRowKind[] }[] = [
  { id: 'sound', title: 'Sound', kinds: ['muted', 'master-volume', 'voice', 'voice-volume'] },
  { id: 'music', title: 'Music', kinds: ['music', 'music-track', 'music-volume'] },
  {
    id: 'effects',
    title: 'Ambience & Effects',
    kinds: ['ambience', 'ambience-volume', 'sfx', 'sfx-volume'],
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    kinds: ['reduced-motion', 'high-visibility', 'bag-animation'],
  },
  {
    id: 'world',
    title: 'Display & World',
    kinds: ['fullscreen', 'time-of-day', 'weather', 'transfer'],
  },
];
const CX = GAME_WIDTH / 2;
const FIRST_ROW_TOP = 195;
const ROW_WIDTH = 604;
const ACTION_HEIGHT = 62;
const VOLUME_HEIGHT = 86;
const TAB_STEP = 168;
const TAB_Y = 131;
const DONE_Y = 645;

interface Row {
  kind: SettingsRowKind;
  hit: Phaser.GameObjects.Rectangle;
  surface: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
}

export class SettingsScene extends Phaser.Scene {
  private readonly accessibility = getBrowserAccessibilitySettingsStore();
  private readonly audio = getVerticalSliceAudio();
  private readonly saveService = getBrowserSaveService();
  private readonly atmosphericTime = getBrowserAtmosphericTimeService(this.saveService);
  private readonly magicalWeather = getBrowserMagicalWeatherService(this.saveService);
  private returnScene = 'MoonflowerGladeScene';
  private transfer: HTMLDialogElement | null = null;
  private closing = false;
  private section = 0;
  private selected = 0;
  private tabs: Phaser.GameObjects.Graphics[] = [];
  private rows: Row[] = [];
  private visibleRows: Row[] = [];
  private doneSurface: Phaser.GameObjects.Graphics | null = null;
  private statusText: Phaser.GameObjects.Text | null = null;
  private touchSettings: TouchSettingsPanel<SettingsRowKind> | null = null;

  public constructor() {
    super('SettingsScene');
  }

  public create(data: SettingsSceneData): void {
    this.returnScene = data.returnScene ?? 'MoonflowerGladeScene';
    this.closing = false;
    this.section = 0;
    this.selected = 0;
    this.rows = [];
    this.visibleRows = [];
    this.tabs = [];
    this.cameras.main.setBackgroundColor('#21162f');
    this.add
      .rectangle(CX, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x21162f)
      .setName('settings-backdrop');
    drawEnamel(this.add.graphics().setName('settings-panel'), CX, 356, 916, 652, 'panel', 32);
    this.add
      .text(CX, 72, `${WORLD} Settings`, {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '34px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('settings-heading');

    SECTIONS.forEach((section, index) => {
      const x = CX + (index - 2) * TAB_STEP;
      const surface = this.add.graphics();
      this.tabs.push(surface);
      createUiActionHitTarget(this, x, TAB_Y, 158, 60, `settings-tab-${section.id}`).on(
        'pointerdown',
        () => this.selectSection(index),
      );
      this.add
        .text(x, TAB_Y, section.title, {
          color: ENAMEL_INK,
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setName(`settings-section-${section.id}`);
      for (const kind of section.kinds) this.createRow(kind);
    });

    this.add
      .text(CX, 596, '← → change section   •   ↑ ↓ choose   •   Enter changes', {
        color: ENAMEL_SOFT_INK,
        fontFamily: UI_FONT,
        fontSize: '14px',
      })
      .setOrigin(0.5);
    this.statusText = this.add
      .text(CX, 562, '', { color: '#ffe5ac', fontFamily: UI_FONT, fontSize: '15px' })
      .setOrigin(0.5);
    this.doneSurface = this.add.graphics().setName('settings-done-surface');
    createUiActionHitTarget(this, CX, DONE_Y, 236, 60, 'settings-done').on('pointerdown', () =>
      this.closeSettings(),
    );
    this.add
      .text(CX, DONE_Y, 'Done', {
        color: '#35243c',
        fontFamily: UI_FONT,
        fontSize: '20px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('settings-done-label');
    this.touchSettings = new TouchSettingsPanel({
      sections: SECTIONS,
      describe: (kind) => this.getRowPresentation(kind),
      readAudio: () => this.audio.getSettings(),
      updateAudio: (patch) => this.audio.updateSettings(patch),
      activate: (kind) => void this.toggleSetting(kind),
      selectSection: (index) => this.selectSection(index),
      close: () => this.closeSettings(),
    });

    const bindings = {
      LEFT: () => this.selectSection((this.section + SECTIONS.length - 1) % SECTIONS.length),
      RIGHT: () => this.selectSection((this.section + 1) % SECTIONS.length),
      UP: () => this.moveSelection(-1),
      DOWN: () => this.moveSelection(1),
      ENTER: () => this.activateSelected(),
      SPACE: () => this.activateSelected(),
    };
    const keyboard = this.input.keyboard;
    const keyHandlers = Object.entries(bindings).map(([key, action]) => {
      const listener = () => {
        if (this.transfer?.open) return;
        if (usesTouchSettings() || document.activeElement?.matches('input, select, button')) return;
        action();
      };
      keyboard?.on(`keydown-${key}`, listener);
      return { key, listener };
    });
    keyboard?.on('keydown-ESC', this.closeSettings, this);
    document.addEventListener('fullscreenchange', this.handleFullscreenChange);
    const cleanUp = [
      this.accessibility.subscribe(() => this.refresh()),
      this.atmosphericTime.subscribe(() => this.refresh()),
      this.magicalWeather.subscribe(() => this.refresh()),
      this.audio.subscribeSettings(() => this.refresh()),
    ];
    this.refresh();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const { key, listener } of keyHandlers) keyboard?.off(`keydown-${key}`, listener);
      keyboard?.off('keydown-ESC', this.closeSettings, this);
      document.removeEventListener('fullscreenchange', this.handleFullscreenChange);
      for (const unsubscribe of cleanUp) unsubscribe();
      this.transfer?.remove();
      this.transfer = null;
      this.touchSettings?.destroy();
      this.touchSettings = null;
    });
  }

  private createRow(kind: SettingsRowKind): void {
    const tall = kind === 'music-track' || kind.endsWith('-volume');
    const height =
      kind === 'music-track'
        ? MUSIC_SETTINGS_LAYOUT.trackHeight
        : kind === 'music-volume'
          ? MUSIC_SETTINGS_LAYOUT.volumeHeight
          : tall
            ? VOLUME_HEIGHT
            : ACTION_HEIGHT;
    const surface = this.add.graphics().setName(`settings-row-surface-${kind}`);
    const hit = createUiActionHitTarget(this, CX, 0, ROW_WIDTH, height, `settings-row-${kind}`);
    const label = this.add
      .text(CX, 0, '', {
        color: ENAMEL_INK,
        fontFamily: UI_FONT,
        fontSize: '18px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName(`settings-row-${kind}-label`);
    const row = { kind, hit, surface, label };
    if (!tall)
      hit.on('pointerdown', () => {
        this.selected = this.visibleRows.indexOf(row);
        void this.toggleSetting(kind);
      });
    this.rows.push(row);
  }

  private selectSection(index: number): void {
    if (index === this.section) return;
    this.section = index;
    this.selected = 0;
    this.showStatus('');
    this.refresh();
  }

  private refresh(): void {
    const kinds = SECTIONS[this.section].kinds;
    const sceneMusic = this.audio.getSettings().musicEnabled;
    this.visibleRows = [];
    const musicSection = SECTIONS[this.section].id === 'music';
    let top = musicSection
      ? sceneMusic
        ? MUSIC_SETTINGS_LAYOUT.sceneTop
        : MUSIC_SETTINGS_LAYOUT.chosenTop
      : FIRST_ROW_TOP;
    for (const row of this.rows) {
      const visible = kinds.includes(row.kind) && !(sceneMusic && row.kind === 'music-track');
      row.hit.setVisible(visible);
      row.surface.setVisible(visible);
      row.label.setVisible(visible);
      const presentation = this.getRowPresentation(row.kind);
      row.label.setText(presentation.label);
      if (row.hit.input) {
        row.hit.input.enabled =
          visible && (!('available' in presentation) || presentation.available !== false);
      }
      if (!visible) continue;
      const height = row.hit.height;
      const y = top + height / 2;
      row.hit.setY(y);
      const musicControl = row.kind === 'music-track' || row.kind === 'music-volume';
      row.label.setY(
        musicControl
          ? top + MUSIC_SETTINGS_LAYOUT.labelOffset
          : y - (height === VOLUME_HEIGHT ? 21 : 0),
      );
      if (height === ACTION_HEIGHT && row.hit.input?.enabled) this.visibleRows.push(row);
      top += height + (musicSection ? MUSIC_SETTINGS_LAYOUT.gap : 12);
    }
    this.selected = Math.min(this.selected, this.visibleRows.length);
    this.drawFocus();
    this.touchSettings?.setSection(this.section);
    this.touchSettings?.refresh();
  }

  private drawFocus(): void {
    for (const [index, tab] of this.tabs.entries()) {
      drawEnamel(
        tab.clear(),
        CX + (index - 2) * TAB_STEP,
        TAB_Y,
        158,
        60,
        'plum',
        14,
        index === this.section,
      );
    }
    for (const row of this.rows) {
      if (!row.hit.visible) continue;
      drawEnamel(
        row.surface.clear(),
        CX,
        row.hit.y,
        ROW_WIDTH,
        row.hit.height,
        'plum',
        16,
        this.visibleRows[this.selected] === row,
      );
    }
    if (this.doneSurface) {
      drawEnamel(
        this.doneSurface.clear(),
        CX,
        DONE_Y,
        236,
        60,
        'gold',
        17,
        this.selected === this.visibleRows.length,
      );
    }
  }

  private moveSelection(delta: number): void {
    const count = this.visibleRows.length + 1;
    this.selected = (this.selected + delta + count) % count;
    this.drawFocus();
  }

  private activateSelected(): void {
    const row = this.visibleRows[this.selected];
    if (row) void this.toggleSetting(row.kind);
    else this.closeSettings();
  }

  private getRowPresentation(kind: SettingsRowKind) {
    if (kind === 'transfer') {
      const available = this.returnScene === 'TitleScene';
      return {
        label: available ? 'Transfer adventure' : 'Transfer from the title screen',
        enabled: false,
        available,
      };
    }
    if (kind === 'bag-animation') {
      const settings = this.accessibility.load();
      const enabled = !settings.instantBag && !settings.reducedMotion;
      return {
        label: settings.reducedMotion
          ? 'Bag animation: Off (reduced motion)'
          : enabled
            ? 'Bag animation: On'
            : 'Bag animation: Off',
        enabled,
        available: !settings.reducedMotion,
      };
    }
    const audio = this.audio.getSettings();
    if (kind === 'master-volume') return { label: 'All sound level', enabled: !audio.muted };
    if (kind === 'music-track') return { label: 'Chosen track', enabled: true };
    if (kind === 'music-volume') return { label: 'Music volume', enabled: true };
    if (kind === 'ambience-volume')
      return { label: 'Ambience volume', enabled: audio.ambienceEnabled };
    if (kind === 'voice')
      return {
        label: 'Voices: ' + (audio.voiceEnabled ? 'On' : 'Off'),
        enabled: audio.voiceEnabled,
      };
    if (kind === 'voice-volume') return { label: 'Voice volume', enabled: audio.voiceEnabled };
    if (kind === 'sfx-volume') return { label: 'Effects volume', enabled: audio.sfxEnabled };
    if (kind === 'time-of-day') {
      const definition = this.atmosphericTime.getDefinition();
      const mode = this.atmosphericTime.getMode() === 'auto' ? 'Auto' : 'Manual';
      return {
        label: `Time of day: ${definition.icon} ${definition.label} · ${mode}`,
        enabled: false,
      };
    }
    if (kind === 'weather') {
      const definition = this.magicalWeather.getDefinition();
      const mode = this.magicalWeather.getMode() === 'auto' ? 'Auto' : 'Manual';
      return {
        label: `Weather: ${definition.icon} ${definition.label} · ${mode}`,
        enabled: false,
      };
    }
    return describeGameSetting(kind, this.snapshot());
  }

  private snapshot() {
    return {
      audio: this.audio.getSettings(),
      accessibility: this.accessibility.load(),
      fullscreenSupported: this.isFullscreenSupported(),
      fullscreenActive: Boolean(document.fullscreenElement),
    };
  }

  private async toggleSetting(kind: SettingsRowKind): Promise<void> {
    if (this.transfer?.open) return;
    if (kind === 'transfer') {
      if (this.returnScene === 'TitleScene') this.transfer = openAdventureTransfer();
      return;
    }
    if (
      kind === 'master-volume' ||
      kind === 'music-track' ||
      kind === 'music-volume' ||
      kind === 'ambience-volume' ||
      kind === 'sfx-volume' ||
      kind === 'voice-volume'
    ) {
      return;
    }
    if (kind === 'time-of-day') {
      this.atmosphericTime.cycleMode();
      this.magicalWeather.refreshAutomatic();
      this.audio.playSfx('ui');
      this.refresh();
      return;
    }
    if (kind === 'weather') {
      this.magicalWeather.cycleMode();
      this.audio.playSfx('ui');
      this.refresh();
      return;
    }

    const audioSettings = this.audio.getSettings();
    if (kind === 'bag-animation') {
      this.accessibility.update({ instantBag: !this.accessibility.load().instantBag });
    } else if (kind === 'muted') {
      this.audio.updateSettings({ muted: !audioSettings.muted });
    } else if (kind === 'music') {
      this.audio.updateSettings({ musicEnabled: !audioSettings.musicEnabled });
    } else if (kind === 'ambience') {
      this.audio.updateSettings({ ambienceEnabled: !audioSettings.ambienceEnabled });
    } else if (kind === 'voice') {
      this.audio.updateSettings({ voiceEnabled: !audioSettings.voiceEnabled });
    } else if (kind === 'sfx') {
      this.audio.updateSettings({ sfxEnabled: !audioSettings.sfxEnabled });
    } else if (kind === 'fullscreen') {
      await this.toggleFullscreen();
      return;
    } else {
      const settings = this.accessibility.load();
      const patch: Partial<AccessibilitySettings> =
        kind === 'reduced-motion'
          ? { reducedMotion: !settings.reducedMotion }
          : { highVisibilityInteractions: !settings.highVisibilityInteractions };
      this.accessibility.update(patch);
    }

    this.audio.playSfx('ui');
    this.refresh();
  }

  private isFullscreenSupported(): boolean {
    return Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
  }

  private async toggleFullscreen(): Promise<void> {
    if (!this.isFullscreenSupported()) {
      this.showStatus('Fullscreen is not available in this browser.');
      this.refresh();
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        const target = document.getElementById('game-shell') ?? document.documentElement;
        await target.requestFullscreen();
      }
      this.audio.playSfx('ui');
    } catch {
      this.showStatus('Fullscreen could not be changed. The game can still be played here.');
    }
    this.refresh();
  }

  private showStatus(message: string): void {
    this.statusText?.setText(message);
    this.touchSettings?.setStatus(message);
  }

  private handleFullscreenChange = (): void => {
    this.refresh();
  };

  private closeSettings(): void {
    if (this.closing || this.transfer?.open) return;
    this.closing = true;
    this.audio.playSfx('ui-back');
    closeExplorationModal(this, this.returnScene);
  }
}
