import Phaser from 'phaser';
import { getBrowserAccessibilitySettingsStore } from '../accessibility/AccessibilitySettings';
import type { DiscoveryService } from '../discovery/DiscoveryService';
import { getSceneInteractionRegistry } from '../interaction/SceneInteractionRegistry';
import { isInteractionModalActive } from '../interaction/InteractionModalState';
import { getBrowserQuestEngine } from '../quests/browserQuestEngine';
import { CritterQuest } from '../quests/CritterQuest';
import { getWorldFeedbackPresenter } from '../ui/WorldFeedbackPresenter';
import { type Critter, critters } from '../../content/valleyCritters';
import { worldDepthForY } from './WorldDepth';

export function preloadCritter(scene: Phaser.Scene, c: Critter) {
  for (const pose of [c.pose + '-idle', c.pose + '-jump', c.roof]) {
    const key = 'critter-' + pose;
    if (!scene.textures.exists(key))
      scene.load.image(key, '/art/critters/' + pose + (pose === c.roof ? '.svg' : '.png'));
  }
}

export function visitCritter(
  scene: Phaser.Scene,
  player: Phaser.GameObjects.Sprite,
  discoveries: DiscoveryService,
  c: Critter,
) {
  const quest = new CritterQuest(c, getBrowserQuestEngine(), discoveries);
  let stage = quest.stage();
  const { den, lost: spot } = c;
  const texture = 'critter-' + c.pose;
  scene.add
    .image(den.x, den.y + 12, 'critter-' + c.roof)
    .setOrigin(0.5, 1)
    .setDisplaySize(240, 152)
    .setDepth(worldDepthForY(den.y))
    .setName(c.id + '-den');
  const home = { x: den.x + 89, y: den.y + 22 };
  let x: number = spot.x,
    y: number = spot.y;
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
    .image(x, y, texture + '-idle')
    .setOrigin(0.5, 0.97)
    .setDisplaySize(78, 78)
    .setName(c.id);
  const trail = scene.add
    .graphics()
    .setDepth(4)
    .setName(c.id + '-trail');

  for (const [tx, ty] of c.trail) {
    if (c.pose === 'worm') {
      const points = Array.from({ length: 10 }, (_, i) => {
        const a = (i * Math.PI) / 5,
          radius = i % 2 === 0 ? 15 : 7;
        return new Phaser.Math.Vector2(tx + Math.sin(a) * radius, ty - Math.cos(a) * radius);
      });
      trail
        .lineStyle(2.5, 0x95421e)
        .fillStyle(0xffce44)
        .fillPoints(points, true)
        .strokePoints(points, true);
      trail.fillStyle(0xfff9dd).fillCircle(tx - 2, ty - 3, 3);
      trail.fillStyle(0xffe686).fillCircle(tx + 17, ty - 10, 3);
      continue;
    }
    if (c.pose === 'bunny') {
      for (const side of [-1, 1]) {
        const x = tx + side * 7,
          y = ty + side * 9;
        trail
          .fillStyle(0x552451, 0.75)
          .fillEllipse(x, y, 14, 18)
          .fillStyle(0xffaddb)
          .fillEllipse(x, y, 11, 15);
        for (const toe of [-1, 0, 1])
          trail.fillCircle(x + toe * 5, y - 11 + Math.abs(toe) * 2, 2.2);
      }
      continue;
    }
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
  function visit(place: 'spot' | 'den') {
    const old = stage;
    try {
      stage = quest.visit(place);
    } catch {
      feedback.showGuidance('Could not save. Please try again.');
      return;
    }
    if (stage === 'searching') feedback.showGuidance(c.name + ' is missing! ' + c.searching);
    if (stage === 'following') {
      joy = 850;
      feedback.showGuidance(c.name + ' wants to follow you! ' + c.following);
    }
    if (stage === 'home') {
      joy = 1100;
      if (old === 'home') feedback.showReaction(c.reaction, home);
      else {
        const count = critters.filter(
          (friend) => getBrowserQuestEngine().getProgress(friend.quest)?.status === 'completed',
        ).length;
        feedback.showGuidance(
          count === critters.length
            ? 'Critter Crossing unlocked! Play at Starlight Arcade.'
            : c.name + ' is safely home! ' + count + ' of ' + critters.length + ' friends rescued.',
        );
      }
    }
  }
  const registry = getSceneInteractionRegistry(scene);
  registry.replaceOwnerTargets('valley-critter', [
    {
      id: 'interaction:' + c.id,
      label: c.name,
      actionLabel: 'Say hello',
      actionKind: 'interact',
      position: spot,
      approachPosition: { x: spot.x - 85, y: spot.y + 48 },
      interactionRadius: 146,
      priority: 34,
      directArea: { width: 94, height: 104, offsetY: -41 },
      visible: () => stage === 'unseen' || stage === 'searching',
      result: { type: 'callback', activate: () => visit('spot') },
    },
    ...(['unseen', 'searching', 'following', 'home'] as const).map((s) => ({
      id: 'interaction:' + c.id + '-den-' + s,
      label: s === 'home' ? c.name : c.door,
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
  let side = 1;
  function tick(_time: number, delta: number) {
    if (isInteractionModalActive(scene)) return;
    const dt = Math.min(delta, 70);
    clock += dt;
    joy = Math.max(0, joy - dt);
    const following = stage === 'following';
    const target = following ? player : stage === 'home' ? home : spot;
    // Stay beside the unicorn when stopped so its name tag cannot hide a friend.
    if (following && Math.abs(player.x - x) > 110) side = player.x > x ? -1 : 1;
    const dx = target.x - x + (following ? side * 96 : 0),
      dy = target.y - y + (following ? 42 : 0),
      distance = Math.hypot(dx, dy);
    const moving = distance > 0.1;
    if (moving) {
      const step = distance > 470 ? 1 : Math.min(distance, dt * 0.57) / distance;
      x += dx * step;
      y += dy * step;
    }

    const worm = c.pose === 'worm',
      bunny = c.pose === 'bunny';
    const time = joy > 0 ? (stage === 'home' ? 1100 : 850) - joy : clock;
    const cycle = bunny ? 900 : worm ? 610 : 415;
    const phase = moving || joy > 0 ? (time % cycle) / cycle : (time % 3600) / cycle;
    const pulse = still || phase >= 1 ? 0 : Math.sin(phase * Math.PI);
    const jump = bunny
      ? Math.abs(Math.sin(phase * 2 * Math.PI)) * (phase < 0.5 ? 1 : 0.63) * (pulse > 0 ? 1 : 0)
      : pulse;
    const lift = jump * (worm ? 5 : bunny ? 36 : 17) * (joy > 0 ? 1.5 : 1);
    const key = texture + (jump > 0.24 || joy > 0 ? '-jump' : '-idle');
    if (dot.texture.key !== key) dot.setTexture(key);
    if (moving && Math.abs(dx) > 2 && worm) dot.setFlipX(dx < 0);
    const sway = worm && !still && phase < 1 ? Math.sin(phase * 2 * Math.PI) : 0;
    dot
      .setRotation(sway * 0.14)
      .setPosition(x + 6 * sway, y - lift)
      .setDepth(worldDepthForY(y, 0.7));
    shadow
      .setPosition(x, y)
      .setScale(1 - jump * 0.32)
      .setDepth(worldDepthForY(y, 0.62));
    trail.setVisible(stage === 'searching' || following);
  }
  tick(0, 0);
  scene.events.on(Phaser.Scenes.Events.POST_UPDATE, tick);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.events.off(Phaser.Scenes.Events.POST_UPDATE, tick);
    unsubscribe();
    registry.clearOwner('valley-critter');
  });
}
