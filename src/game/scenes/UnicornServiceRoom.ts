import { formatShimmers } from '../economy/formatShimmers';
import type Phaser from 'phaser';
import { HORNSMITH_COST, SALON_COST } from '../economy/ServicePrices';
import {
  applyShimmerSpendToSave,
  getShimmerBalanceFromSave,
} from '../economy/ShimmerEconomyService';
import { setInteractionModalActive } from '../interaction/InteractionModalState';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { BANDS, FINISHES, JEWELS } from '../player/OrnateHorn';
import { getPaintedUnicornArt } from '../player/PaintedUnicornRuntime';
import { HORN_STYLES, hornWork, parseUnicornAppearance } from '../player/UnicornAppearance';
import { getBrowserSaveService } from '../save/browserSaveService';
import { createCharacterNameTag } from '../ui/CharacterNameTag';
import { furnishServiceRoom, SALON_HOST, WORKSHOP_HOST } from '../world/ServiceRoomArt';
import { setWorldArrivalFacing } from '../world/WorldArrivalState';
import { WalkableInteriorRuntime } from './WalkableInteriorRuntime';

export function createServiceRoom(
  scene: Phaser.Scene,
  service: 'salon' | 'hornsmith',
): WalkableInteriorRuntime {
  const salon = service === 'salon';
  const resident = salon ? SALON_HOST : WORKSHOP_HOST;
  const approach = { x: salon ? 735 : 715, y: 485 };
  const leave = () => {
    if (salon) scene.scene.start('RainbowMeadowScene', { fromSalon: true });
    else scene.scene.start('CrystalGrottoScene', { fromHornsmith: true });
  };
  const runtime = new WalkableInteriorRuntime(scene, {
    playerTextureKey: 'service-player',
    colliderNamePrefix: 'service',
    playerPresentationScale: salon ? 1.6 : 1.25,
    map: {
      width: 1280,
      height: 720,
      margin: 46,
      playerSpawn: approach,
      colliders: [
        { id: 'wall', x: 640, y: 180, width: 1280, height: 360 },
        {
          id: 'host',
          x: resident.x,
          y: resident.y - (salon ? 0 : 16),
          width: salon ? 146 : 44,
          height: salon ? 70 : 32,
        },
      ],
    },
    onBack: leave,
  });
  furnishServiceRoom(scene, salon);
  setWorldArrivalFacing(scene.scene.key, 'left');
  runtime.create();
  const host = salon ? 'Rosie' : 'The Hornsmith';
  createCharacterNameTag(scene, resident.x, resident.y - (salon ? 92 : 74), host, 0xffdb84, 99);
  const registry = getSceneInteractionRegistry(scene);
  let dialog: HTMLDialogElement | undefined;
  const close = () => {
    if (!dialog) return;
    dialog.remove();
    dialog = undefined;
    setInteractionModalActive(scene, false);
  };
  const talk = () => {
    const store = getBrowserSaveService();
    const save = store.load();
    if (!save || dialog) return;
    setInteractionModalActive(scene, true);
    const panel = document.createElement('dialog');
    dialog = panel;
    panel.setAttribute('aria-label', host);
    panel.style.cssText = `background:linear-gradient(145deg,${salon ? '#993c76' : '#155063'},#281b42);
      border:3px solid #ffda86;border-radius:24px;color:ivory;text-align:center;
      width:min(85vw,680px);max-height:85dvh;margin:auto;padding:2vmin;
      overflow:auto;font:bold clamp(15px,2.5vmin,21px) Trebuchet MS,sans-serif`;
    const add = (label: string) => {
      const line = document.createElement('div');
      line.textContent = label;
      line.style.margin = '1vmin';
      panel.append(line);
      return line;
    };
    const title = add(salon ? 'The Mane Attraction' : 'The Hornsmith’s workshop');
    title.style.cssText = 'color:#ffe8ac;font-size:1.4em';
    add(
      salon
        ? 'Rosie here! Shall we try a new mane and tail?'
        : 'Pick a shape, then layer on colour, metal and a jewel.',
    );
    const price = salon ? SALON_COST : HORNSMITH_COST;
    const balance = getShimmerBalanceFromSave(save);
    add(`You have ${formatShimmers(balance)} · ${formatShimmers(price)} to save`);
    const button = (parent: HTMLElement, label: string, action: () => void) => {
      const control = document.createElement('button');
      control.textContent = label;
      control.style.cssText =
        'background:#fff1da;color:#432344;font:inherit;border:2px solid #ffce71;border-radius:14px;min-height:44px;padding:5px 14px;margin:3px;cursor:pointer';
      control.onclick = action;
      parent.append(control);
      return control;
    };
    const look = parseUnicornAppearance(save.profile.appearance);
    const indices = [
      HORN_STYLES.findIndex((s) => s.id === look.hornStyle),
      ...hornWork(look).split('').map(Number),
    ];
    const design = () => ({
      hornStyle: HORN_STYLES[indices[0]].id,
      hornWork: indices.slice(1).join(''),
    });
    if (!salon) {
      const bench = add('');
      bench.style.cssText =
        'display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:1vw';
      const preview = document.createElement('canvas');
      preview.style.cssText =
        'width:min(32vw,260px);background:radial-gradient(#fff6dc,#c9a6e8);border-radius:45%';
      const tools = document.createElement('div');
      bench.append(preview, tools);
      const paint = () => {
        const art = getPaintedUnicornArt(scene);
        if (!art) return;
        const key = 'forge-preview';
        art.paintUnicornTexture(scene, key, { ...look, ...design() }, 'idle', 2);
        const source = (scene.textures.get(key) as Phaser.Textures.CanvasTexture).getCanvas();
        preview.width = source.width;
        preview.height = source.height;
        preview.getContext('2d')?.drawImage(source, 0, 0);
      };
      const groups = [HORN_STYLES.map((s) => s.label), FINISHES, BANDS, JEWELS];
      groups.forEach((items, i) => {
        const row = document.createElement('div');
        const label = ['Shape', 'Enamel', 'Bands', 'Jewel'][i];
        const value = document.createElement('span');
        value.style.cssText = 'display:inline-block;min-width:9em;font-size:.9em';
        const cycle = (step: number) => {
          indices[i] = (indices[i] + items.length + step) % items.length;
          value.textContent = `${label} · ${items[indices[i]]}`;
          paint();
        };
        button(row, '‹', () => cycle(-1)).setAttribute('aria-label', `Previous ${label}`);
        row.append(value);
        button(row, '›', () => cycle(1)).setAttribute('aria-label', `Next ${label}`);
        tools.append(row);
        value.textContent = `${label} · ${items[indices[i]]}`;
      });
      paint();
    }
    const feedback = add(balance < price ? 'Collect more Shimmers first.' : '');
    feedback.setAttribute('role', 'status');
    button(panel, 'Maybe later', close);
    const offer = salon ? 'Try hairstyles' : `Forge for ${formatShimmers(price)}`;
    const confirm = button(panel, offer, () => {
      if (salon) {
        close();
        scene.scene.start('UnicornCreatorScene', { service });
        return;
      }
      const work = design();
      const current = store.load();
      if (!current?.profile.name || current.createdAt !== save.createdAt) {
        feedback.textContent = 'Your adventure has changed. Please visit again.';
        return;
      }
      const worn = parseUnicornAppearance(current.profile.appearance);
      if (work.hornStyle === worn.hornStyle && work.hornWork === hornWork(worn)) {
        feedback.textContent = 'Try a different design first.';
        return;
      }
      const paid = applyShimmerSpendToSave(current, price);
      if (!paid) {
        feedback.textContent = 'You need more Shimmers.';
        return;
      }
      const profile = { ...paid.profile, appearance: { ...paid.profile.appearance, ...work } };
      if (store.saveWithResult({ ...paid, profile }).status !== 'saved') {
        feedback.textContent = 'Could not save your design. Please try again.';
        return;
      }
      close();
      runtime.refreshPlayerAppearance();
    });
    confirm.style.background = '#ffce71';
    confirm.disabled = balance < price;
    panel.oncancel = close;
    (document.fullscreenElement ?? document.body).append(panel);
    panel.showModal();
  };
  registry.replaceOwnerTargets('services', [
    {
      id: 'interaction:service-host',
      label: host,
      position: resident,
      directArea: salon ? { width: 184, height: 144 } : { width: 86, height: 90, offsetY: -30 },
      interactionRadius: salon ? 225 : 175,
      approachPosition: approach,
      priority: 26,
      actionKind: 'talk',
      actionLabel: 'Talk',
      result: { type: 'callback', activate: talk },
    },
    {
      id: 'interaction:service-exit',
      label: 'Outside',
      position: { x: 640, y: 610 },
      directArea: { width: 162, height: 58 },
      interactionRadius: 80,
      priority: 30,
      actionKind: 'enter',
      actionLabel: 'Leave',
      result: { type: 'callback', activate: leave },
    },
  ]);
  scene.events.once('shutdown', () => {
    close();
    registry.clearOwner('services');
  });
  return runtime;
}
