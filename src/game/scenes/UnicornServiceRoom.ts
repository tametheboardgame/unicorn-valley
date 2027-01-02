import { followSalonPlayer } from '../world/SalonArt';
import { shimmerCoinElement } from '../visual/ShimmerArt';
import { formatShimmers } from '../economy/formatShimmers';
import type Phaser from 'phaser';
import { getWorldConversationPresenter } from '../dialogue/WorldConversationPresenter';
import { HORNSMITH_SPEAKER } from '../world/UnicornServiceArt';
import { HORNSMITH_COST, SALON_COST } from '../economy/ServicePrices';
import { getShimmerBalanceFromSave } from '../economy/ShimmerEconomyService';
import { saveUnicornTreatment, WORKSHOP_LOCKED } from '../economy/UnicornTreatment';
import { canUseWorkshop } from '../story/CrystalSongProgress';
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
  if (salon) followSalonPlayer(scene);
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
  const openTreatment = () => {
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
    add(`You have ${formatShimmers(balance)} · ${formatShimmers(price)} to save`).prepend(
      shimmerCoinElement(),
    );
    const button = (parent: HTMLElement, label: string, action: () => void) => {
      const control = document.createElement('button');
      control.textContent = label;
      control.style.cssText =
        'background:#fff1da;color:#432344;font:inherit;border:2px solid #ffce71;border-radius:14px;min-height:44px;padding:5px 14px;margin:3px;cursor:pointer';
      if (!salon) control.style.minWidth = '46px';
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
        'width:min(60vw,295px,36dvh);background:radial-gradient(#fff6dc,#dfbdf3);border:3px solid #ffda86;border-radius:22% 48% 40% 40%;box-shadow:0 4px 0 #120f31';
      const tools = document.createElement('div');
      preview.setAttribute('aria-label', 'Your unicorn and a close-up of the chosen horn');
      preview.setAttribute('role', 'img');
      tools.style.cssText = 'max-width:100%;flex:1 1 230px';
      bench.append(preview, tools);
      const paint = () => {
        getPaintedUnicornArt(scene)?.paintWorkshopMirror(scene, preview, { ...look, ...design() });
      };
      const groups = [HORN_STYLES.map((s) => s.label), FINISHES, BANDS, JEWELS];
      groups.forEach((items, i) => {
        const row = document.createElement('div');
        const label = ['Shape', 'Enamel', 'Bands', 'Jewel'][i];
        const value = document.createElement('span');
        row.style.cssText =
          'display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;background:#120e333d;border-radius:16px;margin:3px 0';
        value.style.fontSize = '.9em';
        value.setAttribute('aria-live', 'polite');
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
    const locked = !salon && !canUseWorkshop(save);
    const feedback = add(
      locked ? WORKSHOP_LOCKED : balance < price ? 'Collect more Shimmers first.' : '',
    );
    feedback.setAttribute('role', 'status');
    button(panel, 'Maybe later', close);
    const offer = salon ? 'Try hairstyles' : `Forge for ${formatShimmers(price)}`;
    const confirm = button(panel, offer, () => {
      if (salon) {
        close();
        scene.scene.start('UnicornCreatorScene', { service });
        return;
      }
      const result = saveUnicornTreatment(store, save, { service: 'hornsmith', ...design() });
      if ('error' in result) {
        feedback.textContent = result.error;
        return;
      }
      close();
      runtime.refreshPlayerAppearance();
    });
    confirm.style.background = '#ffce71';
    confirm.disabled = locked || balance < price;
    panel.oncancel = close;
    (document.fullscreenElement ?? document.body).append(panel);
    panel.showModal();
  };
  const talk = () => {
    const save = getBrowserSaveService().load();
    if (!save || dialog) return;
    const conversations = getWorldConversationPresenter();
    const speaker = salon ? 'resident:rosie' : HORNSMITH_SPEAKER;
    if (!salon && !canUseWorkshop(save)) {
      conversations.startShort(
        scene,
        speaker,
        host,
        'My tools are asleep! Play all three notes with Echo to wake them.',
      );
      return;
    }
    conversations.startChoice(
      scene,
      speaker,
      host,
      salon
        ? 'Rosie here! Shall we try a new mane and tail?'
        : 'Pick a shape, then layer on colour, metal and a jewel. Would you like to try a design?',
      [
        // Advancing with Enter/E/Space alone should decline, not start a service.
        { id: 'later', label: 'Maybe later' },
        { id: 'browse', label: salon ? 'Try hairstyles' : 'Browse designs' },
      ],
      {
        onChoice: (choice) => {
          if (choice === 'browse' && scene.scene.isActive()) openTreatment();
        },
      },
    );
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
      doorDirection: 'down',
      label: 'Outside',
      position: { x: 640, y: 610 },
      directArea: { width: 162, height: 58 },
      activationMode: 'walk-through',
      interactionRadius: 34,
      worldAffordance: false,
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
