import type Phaser from 'phaser';
import '../../bagProfile.css';
import { bagWardrobe, saveBagProfile } from '../inventory/BagProfile';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { getWalkableWorldPlayer } from '../player/PlayerEntity';
import { parseUnicornAppearance } from '../player/UnicornAppearance';
import { getBrowserSaveService } from '../save/browserSaveService';
import { getSceneManifestEntry, isSceneKey } from '../scenes/SceneManifest';
import { CanvasDomOverlayBridge } from './CanvasDomOverlayBridge';
import { supportsExplorationShell } from './ExplorationShellConfig';

const PREVIEW = 'bag-profile-preview';

function element<K extends keyof HTMLElementTagNameMap>(
  type: K,
  parent: HTMLElement,
  text = '',
  className = '',
) {
  const child = document.createElement(type);
  child.className = className;
  child.textContent = text;
  parent.append(child);
  return child;
}

function activityRunning(scene: Phaser.Scene): boolean {
  return scene.game.scene.getScenes(true).some((active) => {
    const key = active.scene.key;
    if (!isSceneKey(key)) return false;
    const { category } = getSceneManifestEntry(key);
    return category === 'activity' || category === 'race';
  });
}

export function mountBagProfile(scene: Phaser.Scene, returnScene: string) {
  const host = scene.game.canvas.parentElement;
  const store = getBrowserSaveService();
  const initial = store.load();
  if (!host || !initial?.profile.name || !supportsExplorationShell(returnScene)) return;
  const bridge = new CanvasDomOverlayBridge(scene.game, host);
  const entry = document.createElement('button');
  entry.type = 'button';
  entry.className = 'bag-profile-entry';
  entry.setAttribute('aria-label', 'My unicorn, name and accessories');
  const title = element('span', entry, initial.profile.name);
  element('strong', entry, 'Name & accessories  ›');
  bridge.register(entry, () => ({ x: 141, y: 597, width: 998, height: 64, minCssHeight: 44 }));

  let panel: HTMLDialogElement | undefined;
  const canEdit = () =>
    scene.scene.isActive() && scene.scene.isPaused(returnScene) && !activityRunning(scene);
  const close = () => {
    if (!panel) return;
    panel.close();
    panel.remove();
    panel = undefined;
    if (scene.textures.exists(PREVIEW)) scene.textures.remove(PREVIEW);
  };

  entry.onkeydown = entry.onkeyup = (event) => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  };
  entry.onclick = () => {
    const save = store.load();
    if (panel || !save?.profile.name || !canEdit()) return;
    const { choices, equipped } = bagWardrobe(save);
    const look = parseUnicornAppearance(save.profile.appearance);
    const art = getPaintedUnicornArt(scene);
    let selected = equipped;

    const dialog = document.createElement('dialog');
    panel = dialog;
    dialog.className = 'bag-profile';
    dialog.setAttribute('aria-label', 'My unicorn');
    dialog.oncancel = (event) => {
      event.preventDefault();
      close();
    };
    for (const type of ['keydown', 'keyup', 'pointerdown', 'pointerup']) {
      dialog.addEventListener(type, (event) => event.stopPropagation());
    }

    element('h2', dialog, 'My unicorn');
    const body = element('div', dialog, '', 'bag-profile-body');
    const mirror = element('div', body, '', 'bag-profile-mirror');
    const preview = element('canvas', mirror);
    preview.setAttribute('aria-hidden', 'true');
    const caption = element('strong', mirror);
    const controls = element('div', body, '', 'bag-profile-controls');
    const nameLabel = element('label', controls, 'Name');
    const input = element('input', nameLabel);
    input.type = 'text';
    input.maxLength = 16;
    input.value = save.profile.name;
    input.autocomplete = 'off';
    input.onfocus = () => input.select();

    element('h3', controls, 'Accessories');
    const grid = element('div', controls, '', 'bag-profile-choices');
    const cards = choices.map((choice) => {
      const card = element('button', grid);
      card.type = 'button';
      card.autofocus = choice.key === equipped;
      card.setAttribute('aria-label', choice.label);
      const icon = art?.createPaintedComponent(scene, 'accessory', choice.style, undefined);
      if (icon) card.append(icon);
      element('span', card, choice.label);
      card.onclick = () => {
        selected = choice.key;
        update();
      };
      return card;
    });
    element('p', controls, 'Find more at Twinkle & Thread in Sunbeam Village.');
    const feedback = element('div', dialog, '', 'bag-profile-feedback');
    feedback.setAttribute('role', 'status');
    const actions = element('div', dialog, '', 'bag-profile-actions');
    const cancel = element('button', actions, 'Cancel');
    const confirm = element('button', actions, 'Save changes');
    cancel.onclick = close;
    confirm.onclick = () => {
      const result = saveBagProfile(store, input.value, selected, canEdit, save.createdAt);
      if ('error' in result) {
        feedback.textContent = result.error ?? 'Please try again.';
        return;
      }
      title.textContent = result.name;
      const world = scene.scene.get(returnScene);
      getWalkableWorldPlayer(world)?.refreshProfile(result.name, result.appearance);
      close();
    };

    function update() {
      const index = choices.findIndex((choice) => choice.key === selected);
      const choice = choices[index];
      cards.forEach((card, i) => {
        card.setAttribute('aria-pressed', String(i === index));
      });
      feedback.textContent = '';
      caption.textContent = choice.label;
      if (!art) return;
      art.paintUnicornTexture(scene, PREVIEW, { ...look, accessory: choice.style }, 'idle', 2);
      const source = (scene.textures.get(PREVIEW) as Phaser.Textures.CanvasTexture).getCanvas();
      preview.width = source.width;
      preview.height = source.height;
      preview.getContext('2d')?.drawImage(source, 0, 0);
    }
    update();
    (document.querySelector('#game-shell') ?? document.body).append(dialog);
    dialog.showModal();
    cards[choices.findIndex((choice) => choice.key === selected)].focus({ preventScroll: true });
  };

  return {
    isOpen: () => Boolean(panel),
    destroy: () => {
      close();
      bridge.destroy();
    },
  };
}
