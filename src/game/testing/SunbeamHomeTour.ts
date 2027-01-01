import Phaser from 'phaser';
import { getBrowserAtmosphericTimeService } from '../atmosphere/AtmosphericTimeService';
import { UI_FONT } from '../ui/uiTheme';
import type { BrowserDiagnosticsApi } from './BrowserDiagnostics';

// One-shot chooser on the isolated homes preview. Use the real doors, bell and quest.
export function showHomeTour(game: Phaser.Game, api: BrowserDiagnosticsApi) {
  const panel = document.createElement('dialog');
  panel.style.cssText = `width:min(84vw,480px);max-height:85dvh;overflow:auto;padding:clamp(12px,3vmin,28px);background:#fff5df;color:#533055;border:4px solid #edb667;border-radius:26px;box-shadow:0 8px 40px #3b194c73;text-align:center;font:600 clamp(15px,2.6vmin,19px) ${UI_FONT}`;
  const title = document.createElement('strong');
  title.textContent = 'A visit to the Valley';
  title.style.cssText = 'display:block;font-size:1.5em;margin-bottom:8px';
  panel.append(title, 'Choose a doorstep. Reload to visit another.');
  panel.setAttribute('aria-label', 'A visit to the Valley');
  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin:16px 0';
  const label = document.createElement('label');
  const evening = document.createElement('input');
  evening.type = 'checkbox';
  evening.checked = true;
  evening.style.cssText = 'accent-color:#854077;width:22px;height:22px;vertical-align:middle';
  label.append(evening, ' Sunset • friends at home');
  label.style.cssText = 'display:block;padding:12px;cursor:pointer';
  panel.append(grid, label);
  const remove = () => {
    panel.close();
    panel.remove();
  };
  game.events.once(Phaser.Core.Events.DESTROY, remove);
  panel.addEventListener('cancel', () => remove());
  for (const [name, x, y, colour] of [
    ['Windmill Lookout', 1080, 622, '#216879'],
    ['Rosehip Cottage', 1630, 1695, '#983d5e'],
    ['Bluebell Cottage', 2045, 1740, '#505491'],
    ['Sunpetal Cottage', 2508, 1455, '#925020'],
  ] as const) {
    const button = document.createElement('button');
    button.textContent = name;
    button.style.cssText = `font:inherit;min-height:62px;background:${colour};color:white;border:0;border-radius:15px;padding:10px;cursor:pointer;touch-action:manipulation`;
    button.onclick = () => {
      const scene = name === 'Windmill Lookout' ? 'RainbowMeadowScene' : 'SunbeamVillageScene';
      getBrowserAtmosphericTimeService().setMode(evening.checked ? 'sunset' : 'morning');
      remove();
      const arrive = () => {
        if (!game.scene.isActive(scene)) return;
        game.events.off(Phaser.Core.Events.POST_STEP, arrive);
        api.setArcadeSpritePosition(scene, 'world-player-unicorn', x, y);
      };
      game.events.on(Phaser.Core.Events.POST_STEP, arrive);
      api.startScene(scene, {}, true);
    };
    grid.append(button);
  }
  document.body.append(panel);
  panel.showModal();
}
