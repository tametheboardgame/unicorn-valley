import Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import type { DiscoveryService } from '../discovery/DiscoveryService';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { dottieHints, MeadowCritterQuest } from '../quests/MeadowCritterQuest';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { RAINBOW_MEADOW_LAYOUT } from './RainbowMeadowMap';
import { worldDepthForY } from './WorldDepth';

export function preloadCritter(scene: Phaser.Scene) {
  for (const pose of ['mint-idle', 'mint-jump', 'den']) {
    const key = 'critter-' + pose;
    if (!scene.textures.exists(key))
      scene.load.image(key, '/art/critters/' + pose + (pose === 'den' ? '.svg' : '.png'));
  }
}

export function visitMeadowCritter(
  scene: Phaser.Scene,
  player: Phaser.GameObjects.Sprite,
  discoveries: DiscoveryService,
) {
  const quest = new MeadowCritterQuest(getBrowserQuestEngine(), discoveries);
  let stage = quest.stage();
  const { den, pond } = RAINBOW_MEADOW_LAYOUT.critter;
  const house = scene.add
    .image(den.x, den.y + 12, 'critter-den')
    .setOrigin(0.5, 1)
    .setDisplaySize(208, 152)
    .setDepth(worldDepthForY(den.y))
    .setName('dottie-den');
  const home = { x: den.x + 89, y: den.y + 22 };
  let x: number = pond.x,
    y: number = pond.y;
  if (stage === 'following') {
    x = player.x + 92;
    y = player.y + 42;
  }
  if (stage === 'home') {
    x = home.x;
    y = home.y;
  }
  const shadow = scene.add.ellipse(x, y, 54, 13, 0x473154, 0.24);
  const dot = scene.add
    .image(x, y, 'critter-mint-idle')
    .setOrigin(0.5, 0.97)
    .setDisplaySize(78, 78)
    .setName('dottie');
  const trail = scene.add.graphics().setDepth(4).setName('dottie-trail');
  // Little purple flower prints connect the two banks of the walk.
  for (const [tx, ty] of [
    [1092, 960],
    [1212, 950],
    [1340, 928],
    [1460, 912],
    [1620, 890],
    [1735, 830],
    [1820, 770],
  ]) {
    for (let i = 0; i < 5; i++)
      trail
        .fillStyle(0x9854b8, 0.8)
        .fillCircle(tx + Math.sin(i * 1.257) * 7, ty + Math.cos(i * 1.257) * 6, 4);
    trail.fillStyle(0xffec91).fillCircle(tx, ty, 4);
  }
  const settings = getBrowserAccessibilitySettingsStore();
  let still = settings.load().reducedMotion;
  const unsubscribe = settings.subscribe((value) => {
    still = value.reducedMotion;
  });
  let clock = 0,
    joy = 0;
  const feedback = getWorldFeedbackPresenter(scene);
  function visit(place: 'pond' | 'den') {
    const old = stage;
    try {
      stage = quest.visit(place);
    } catch {
      feedback.showGuidance('Could not save. Please try again.');
      return;
    }
    if (stage === 'searching') feedback.showGuidance('Dottie is missing! ' + dottieHints.searching);
    if (stage === 'following') {
      joy = 850;
      feedback.showGuidance('Dottie wants to follow you! ' + dottieHints.following);
    }
    if (stage === 'home') {
      joy = 1100;
      if (old === 'home') feedback.showReaction('A happy hop for you!', home);
      else feedback.showGuidance('Dottie is safely home! Come back to play any time.');
    }
  }
  const registry = getSceneInteractionRegistry(scene);
  registry.replaceOwnerTargets('meadow-critter', [
    {
      id: 'interaction:dottie',
      label: 'Dottie',
      actionLabel: 'Say hello',
      actionKind: 'interact',
      position: pond,
      interactionRadius: 146,
      priority: 34,
      directArea: { width: 94, height: 104, offsetY: -41 },
      visible: () => stage === 'unseen' || stage === 'searching',
      result: { type: 'callback', activate: () => visit('pond') },
    },
    ...(['unseen', 'searching', 'following', 'home'] as const).map((s) => ({
      id: 'interaction:dottie-den-' + s,
      label: s === 'home' ? 'Dottie' : 'Spotted den',
      actionLabel: s === 'home' ? 'Play' : s === 'following' ? 'Help home' : 'Look inside',
      actionKind: 'inspect' as const,
      position: den,
      approachPosition: { x: den.x, y: den.y + 78 },
      interactionRadius: 162,
      priority: 34,
      directArea: { width: 245, height: 158, offsetY: -56 },
      visible: () => stage === s,
      result: { type: 'callback' as const, activate: () => visit('den') },
    })),
  ]);
  function tick(_time: number, delta: number) {
    if (isInteractionModalActive(scene)) return;
    const dt = Math.min(delta, 70);
    clock += dt;
    joy = Math.max(0, joy - dt);
    const following = stage === 'following';
    const target = following ? player : stage === 'home' ? home : pond;
    const dx = target.x - x,
      dy = target.y - y + (following ? 42 : 0),
      distance = Math.hypot(dx, dy);
    const remaining = distance - (following ? 95 : 0);
    const moving = remaining > 2;
    if (moving) {
      const step = distance > 470 ? 1 : Math.min(remaining, dt * 0.57) / distance;
      x += dx * step;
      y += dy * step;
    }
    const phase = joy > 0 ? joy / 460 : moving ? clock / 415 : (clock % 3700) / 580;
    const jump = still
      ? 0
      : Math.sin(Math.PI * (moving || joy > 0 ? phase % 1 : Math.min(phase, 1)));
    const key = jump > 0.24 || joy > 0 ? 'critter-mint-jump' : 'critter-mint-idle';
    if (dot.texture.key !== key) dot.setTexture(key);
    dot.setPosition(x, y - jump * (joy > 0 ? 32 : 17)).setDepth(worldDepthForY(y, 0.7));
    shadow
      .setPosition(x, y)
      .setScale(1 - jump * 0.32)
      .setDepth(worldDepthForY(y, 0.62));
    trail.setVisible(stage === 'searching' || following);
    house.setAlpha(
      player.y < den.y - 28 && Math.abs(player.x - den.x) < 115 && player.y > den.y - 148
        ? 0.55
        : 1,
    );
  }
  tick(0, 0);
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
    unsubscribe();
    registry.clearOwner('meadow-critter');
  });
}
