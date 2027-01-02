import { getMeadowPreviewService } from '../save/browserSaveService';
import {
  PICNIC_READY_FLAG,
  PICNIC_THEME_FLAGS,
  type PicnicTheme,
} from '../../content/r4PicnicEvent';
import { MAPLE_CAKE_QUEST_ID } from '../../content/r6VillageContent';
import { cottageStops, prepareCottageVisit } from './CottageTour';
import Phaser from 'phaser';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { preventPhaserPointerInput } from '../input/PointerTouchInputAdapter';
import { UI_FONT } from '../ui/uiTheme';
import type { BrowserDiagnosticsApi } from './BrowserDiagnostics';

const beachStops = [
  ['Woods gate', 375, 1140, '#21685c'],
  ['Shell Cove', 855, 904, '#216879'],
  ['Driftwood Walk', 1430, 1190, '#925020'],
  ['Starlight Station', 1580, 784, '#21685c'],
  ['Star Dunes', 2423, 914, '#925020'],
  ['Beach Cup', 3130, 796, '#983d5e'],
  ['Tide Pools', 1870, 1778, '#216879'],
  ['Moonlit Point', 3100, 1565, '#505491'],
  ['Water’s edge', 738, 1830, '#216879'],
  ['Starlight Pier', 1180, 1945, '#21685c'],
  ['Arcade', 1057, 2618, '#983d5e'],
  ['Ferry', 1980, 2530, '#505491'],
] as const;

const meadowStops = [
  ['Rainbow Disc', 675, 1625, '#21685c'],
  ['Practice hoops', 973, 1380, '#216879'],
  ['Rainbow Run', 2890, 340, '#925020'],
  ['Crystal falls', 2915, 1212, '#216879'],
  ['Follow the stream', 2990, 1690, '#216879'],
  ['Picnic Hill', 1740, 1785, '#21685c'],
  ['Sunshine picnic', 1740, 1910, '#925020'],
  ['Moonflower picnic', 1740, 1910, '#505491'],
  ['Rainbow picnic', 1740, 1910, '#983d5e'],
  ['Dottie by the pond', 1870, 782, '#21685c'],
  ['Spotted den', 1055, 1090, '#983d5e'],
  ['The Mane Attraction', 425, 669, '#854077'],
] as const;

const picnics: Readonly<Partial<Record<string, PicnicTheme>>> = {
  'Sunshine picnic': 'sunshine',
  'Moonflower picnic': 'moonflower',
  'Rainbow picnic': 'rainbow',
};

function prepareMeadowVisit(name: string) {
  const guest = getMeadowPreviewService();
  const save = guest?.load();
  if (!guest || !save) return false;
  const theme = picnics[name];
  if (theme) {
    save.world.flags[PICNIC_READY_FLAG] = true;
    save.world.flags[PICNIC_THEME_FLAGS[theme]] = true;
    save.quests.byQuestId[MAPLE_CAKE_QUEST_ID] = {
      status: 'completed',
      currentStepId: null,
      completedAt: save.createdAt,
    };
    guest.save(save);
  }
  return true;
}

// One-shot chooser on the isolated preview. Picnic themes use the page-local save.
export function showWorldTour(
  game: Phaser.Game,
  api: BrowserDiagnosticsApi,
  visit:
    | 'beach'
    | 'meadow'
    | 'homes'
    | 'woods'
    | 'brook'
    | 'glade'
    | 'cottage'
    | 'village'
    | 'shops',
) {
  const beach = visit === 'beach';
  const meadow = visit === 'meadow';
  const shops = visit === 'shops';
  const village = visit === 'village';
  const cottage = visit === 'cottage';
  const glade = visit === 'glade';
  const brook = visit === 'brook';
  const woods = visit === 'woods';
  const panel = document.createElement('dialog');
  // On portrait tablets the chooser can sit directly over the live HUD.
  preventPhaserPointerInput(panel);
  panel.addEventListener('pointerdown', (event) => event.stopPropagation());
  panel.style.cssText = `width:min(84vw,480px);max-height:85dvh;overflow:auto;padding:clamp(12px,3vmin,28px);background:#fff5df;color:#533055;border:4px solid #edb667;border-radius:26px;box-shadow:0 8px 40px #3b194c73;text-align:center;font:600 clamp(15px,2.6vmin,19px) ${UI_FONT}`;
  const title = document.createElement('strong');
  title.textContent = beach
    ? 'Starlight Beach'
    : meadow
      ? 'Rainbow Meadow'
      : shops
        ? 'Sunbeam shops'
        : village
          ? 'Sunbeam Village'
          : cottage
            ? 'Moonflower Cottage'
            : glade
              ? 'Moonflower Glade'
              : brook
                ? 'Along Crystal Brook'
                : woods
                  ? 'A walk in Whispering Woods'
                  : 'A visit to the Valley';
  title.style.cssText = 'display:block;font-size:1.5em;margin-bottom:8px';
  panel.append(
    title,
    beach || meadow
      ? 'Pick a starting spot. Reload for a fresh visit. Your adventure stays safe.'
      : shops
        ? 'Choose a shop. Try spending your six Shimmers. Reload for a fresh visit.'
        : cottage
          ? 'Choose a visit. Reload to try another. Changes stay in this preview.'
          : village || brook || glade
            ? 'Choose a place to explore. Reload to try another stop.'
            : woods
              ? 'Start with Fern to light the Grove. Reload to try another path.'
              : 'Choose a doorstep. Reload to visit another.',
  );
  panel.setAttribute('aria-label', title.textContent);
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0';
  const label = document.createElement('label');
  const evening = document.createElement('input');
  evening.type = 'checkbox';
  evening.checked = visit === 'homes';
  evening.style.cssText = 'accent-color:#854077;width:22px;height:22px;vertical-align:middle';
  label.append(evening, visit !== 'homes' ? ' Sunset' : ' Sunset • friends at home');
  label.style.cssText = 'display:block;padding:12px;cursor:pointer';
  panel.append(grid, label);
  const remove = () => {
    panel.close();
    panel.remove();
  };
  game.events.once(Phaser.Core.Events.DESTROY, remove);
  panel.addEventListener('cancel', () => remove());
  const stops: readonly (readonly [string, number, number, string])[] = beach
    ? beachStops
    : meadow
      ? meadowStops
      : shops
        ? [
            ['Sunbeam Bakery', 0, 0, '#983d5e'],
            ['Twinkle & Thread', 0, 0, '#854077'],
          ]
        : village
          ? [
              ['Sunbeam Fountain', 1300, 1060, '#216879'],
              ['Sunbeam Bakery', 420, 490, '#983d5e'],
              ['Twinkle & Thread', 1720, 422, '#854077'],
              ['Story House steps', 1980, 523, '#505491'],
              ['Willow’s garden', 625, 1420, '#21685c'],
              ['Village chess', 1180, 1408, '#925020'],
              ['Rosehip & Bluebell', 1835, 1612, '#983d5e'],
              ['Sunpetal Cottage', 2345, 1295, '#925020'],
              ['Playground', 2660, 1680, '#216879'],
              ['Moonflower path', 330, 950, '#21685c'],
            ]
          : cottage
            ? cottageStops
            : glade
              ? [
                  ['Moonflower Cottage', 560, 705, '#983d5e'],
                  ['Old Garden Gate', 315, 900, '#21685c'],
                  ['Moonflower Bridge', 1400, 900, '#216879'],
                  ['Moonflower Field', 1890, 1185, '#505491'],
                  ['Hollow Tree', 2050, 700, '#854077'],
                  ['Inside the Nook', 640, 570, '#925020'],
                ]
              : brook
                ? [
                    ['Ripple', 1450, 912, '#216879'],
                    ['Meadow gorge', 396, 1090, '#21685c'],
                    ['River crystals', 1290, 1340, '#216879'],
                    ['Upper spring', 1570, 745, '#505491'],
                    ['River fork', 2540, 1535, '#21685c'],
                    ['Ice bridges', 2220, 1367, '#216879'],
                    ['Waterfall mist', 3100, 960, '#21685c'],
                    ['Woods path', 3170, 1410, '#854077'],
                    ['Reflection Pool', 1940, 1710, '#505491'],
                    ['Prism Grotto', 2285, 1784, '#854077'],
                    ['Crystalarium', 1280, 1620, '#216879'],
                    ['Crystal Cup', 2810, 345, '#925020'],
                    ['Meadow outflow', 2830, 1540, '#216879'],
                  ]
                : woods
                  ? [
                      ['Follow Fern', 2745, 1115, '#21685c'],
                      ['Brook entrance', 375, 1090, '#216879'],
                      ['Mooncap Grove', 1065, 720, '#505491'],
                      ['Glowfern Arch', 1770, 1090, '#854077'],
                      ['Mooncap Ring', 2040, 1510, '#76396e'],
                      ['Beach path', 2700, 1545, '#925020'],
                    ]
                  : [
                      ['Windmill Lookout', 1080, 622, '#216879'],
                      ['Rosehip Cottage', 1630, 1695, '#983d5e'],
                      ['Bluebell Cottage', 2045, 1740, '#505491'],
                      ['Sunpetal Cottage', 2508, 1455, '#925020'],
                    ];
  for (const [name, x, y, colour] of stops) {
    const button = document.createElement('button');
    button.textContent = name;
    button.style.cssText = `font:inherit;min-height:62px;background:${colour};color:white;border:0;border-radius:15px;padding:10px;cursor:pointer;touch-action:manipulation`;
    button.onclick = () => {
      if (meadow && !prepareMeadowVisit(name)) return;
      if (cottage && !prepareCottageVisit(name)) return;
      const scene = beach
        ? 'StarlightBeachScene'
        : cottage
          ? 'CottageInteriorScene'
          : glade
            ? name === 'Inside the Nook'
              ? 'HollowTreeNookScene'
              : 'MoonflowerGladeScene'
            : meadow || name === 'Meadow outflow' || name === 'Windmill Lookout'
              ? 'RainbowMeadowScene'
              : brook
                ? 'CrystalBrookScene'
                : woods
                  ? 'WhisperingWoodsScene'
                  : 'SunbeamVillageScene';
      getBrowserAtmosphericTimeService().setMode(evening.checked ? 'sunset' : 'morning');
      remove();
      if (shops) {
        api.startScene(
          'VillageInteriorScene',
          { interiorId: name === 'Sunbeam Bakery' ? 'bakery' : 'accessory-shop' },
          true,
        );
        return;
      }
      if (cottage) {
        api.startScene(
          scene,
          { playerPosition: { x, y }, decorateMode: name === 'Try decorating' },
          true,
        );
        return;
      }
      const arrive = () => {
        if (!game.scene.isActive(scene)) return;
        game.events.off(Phaser.Core.Events.POST_STEP, arrive);
        api.setArcadeSpritePosition(scene, 'world-player-unicorn', x, y);
      };
      if ((village || glade) && game.scene.isActive(scene)) {
        arrive();
        return;
      }
      game.events.on(Phaser.Core.Events.POST_STEP, arrive);
      api.startScene(scene, {}, true);
    };
    grid.append(button);
  }
  document.body.append(panel);
  panel.showModal();
}
