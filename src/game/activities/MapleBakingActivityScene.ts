import Phaser from 'phaser';
import { MAPLE_REPEAT_BAKE_COST } from '../../content/r6VillageContent';
import {
  BAKERY_OUTCOMES,
  type BakeryCakeTheme,
  type BakeryFinish,
  type BakeryTopping,
} from '../../content/r65RepeatableActivities';
import { isReducedMotionEnabled } from '../accessibility/AccessibilitySettings';
import { playActivitySfx } from '../audio/ActivityAudio';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/gameConstants';
import { formatShimmers } from '../economy/formatShimmers';
import { applyShimmerEarnToSave, ShimmerEconomyService } from '../economy/ShimmerEconomyService';
import { returnFromMiniGame } from '../minigames/MiniGameLauncher';
import {
  canApplyAdventureEffect,
  runMiniGameAdventureEffect,
} from '../minigames/MiniGameOutcomeGateway';
import { type MiniGameSession, readMiniGameSession } from '../minigames/MiniGameSession';
import { getBrowserSaveService } from '../save/browserSaveService';
import { type PortraitModalAction, PortraitModalCompanion } from '../ui/PortraitModalCompanion';
import { UI_DESIGN_TOKENS } from '../ui/UiDesignSystem';
import { createLabelledUiAction, drawUiPanel } from '../ui/UiPrimitives';
import { UI_COLOURS, UI_FONT } from '../ui/uiTheme';
import {
  completeMapleQuestCake,
  getMapleBakingProgress,
  judgeMapleCake,
  type MapleCakeJudgement,
  recordMapleBakingCake,
} from './MapleBakingActivity';
import {
  advanceIcing,
  BAKING_CHALLENGES,
  BAKING_LEVELS,
  type BakingLevel,
  bakingTip,
} from './MapleBakingChallenge';
import { BAKING_TABLE, paintCake, paintChoice, paintSponge } from './MapleCakeArt';

interface MapleBakingSceneData {
  returnScene?: string;
  mode?: BakingMode;
}

type BakingMode = 'quest' | 'repeatable';
type BakingStage = 'recipe' | 'measure' | 'mix' | 'stack' | 'icing' | 'decorate' | 'result';

interface Choice<T> {
  value: T;
  label: string;
  icon: string;
  colour: number;
}

interface RecipeDefinition extends Choice<BakeryCakeTheme> {
  recipeLine: string;
  targets: readonly [number, number, number];
}

interface IngredientDefinition {
  id: 'flour' | 'milk' | 'sparkle';
  label: string;
  icon: string;
  colour: number;
}

const RECIPES: readonly RecipeDefinition[] = [
  {
    value: 'sunshine',
    label: 'Sunshine Cake',
    icon: '☀️',
    colour: 0xffdc77,
    recipeLine: '3 flour scoops · 2 cloud-milk pours · 1 sparkle spoon',
    targets: [0.68, 0.52, 0.4],
  },
  {
    value: 'moonflower',
    label: 'Moonflower Cake',
    icon: '🌙',
    colour: 0xb9a6ef,
    recipeLine: '2 flour scoops · 3 cloud-milk pours · 1 sparkle spoon',
    targets: [0.56, 0.7, 0.43],
  },
  {
    value: 'rainbow',
    label: 'Rainbow Cake',
    icon: '🌈',
    colour: 0xf09ab7,
    recipeLine: '3 flour scoops · 2 cloud-milk pours · 2 sparkle spoons',
    targets: [0.64, 0.54, 0.66],
  },
];

const INGREDIENTS: readonly IngredientDefinition[] = [
  { id: 'flour', label: 'Cloud Flour', icon: '🌾', colour: 0xf5d8a4 },
  { id: 'milk', label: 'Cloud Milk', icon: '🥛', colour: 0xccecf1 },
  { id: 'sparkle', label: 'Sparkle Sugar', icon: '✨', colour: 0xf6b9d8 },
];

const TOPPINGS: readonly Choice<BakeryTopping>[] = [
  { value: 'berries', label: 'Berry dots', icon: '🍓', colour: 0xf5a0ad },
  { value: 'clouds', label: 'Cloud puffs', icon: '☁️', colour: 0xd8f0f4 },
  { value: 'stars', label: 'Sugar stars', icon: '⭐', colour: 0xffe28b },
];

const FINISHES: readonly Choice<BakeryFinish>[] = [
  { value: 'sprinkles', label: 'Sprinkle shower', icon: '✨', colour: 0xffcfef },
  { value: 'swirl', label: 'Icing swirl', icon: '🌀', colour: 0xb5e5df },
  { value: 'ribbon', label: 'Cake ribbon', icon: '🎀', colour: 0xf2a9bd },
];

const MIX_CENTRE = { x: GAME_WIDTH / 2, y: 388 } as const;
const MIX_RADIUS_X = 112;
const MIX_RADIUS_Y = 56;

const ICING_LEFT = GAME_WIDTH / 2 - 220;
const ICING_RIGHT = GAME_WIDTH / 2 + 220;
const ICING_CENTRE_Y = 420;

function average(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function recipeFor(theme: BakeryCakeTheme | null): RecipeDefinition | null {
  return RECIPES.find((recipe) => recipe.value === theme) ?? null;
}

function choiceLabel<T>(choices: readonly Choice<T>[], value: T | null): string {
  return choices.find((choice) => choice.value === value)?.label ?? 'not added yet';
}

export class MapleBakingActivityScene extends Phaser.Scene {
  private miniGameSession: MiniGameSession | null = null;
  private returnScene = 'VillageInteriorScene';
  private mode: BakingMode = 'repeatable';
  private stage: BakingStage = 'recipe';
  private body: Phaser.GameObjects.Container | null = null;
  private portraitCompanion: PortraitModalCompanion | null = null;

  private theme: BakeryCakeTheme | null = null;
  private ingredientIndex = 0;
  private ingredientScores: number[] = [];
  private measureFill = 0;
  private measureHolding = false;
  private measureMeterGraphics: Phaser.GameObjects.Graphics | null = null;
  private measureValueText: Phaser.GameObjects.Text | null = null;

  private mixDragging = false;
  private mixTravel = 0;
  private mixQualityTotal = 0;
  private mixSamples = 0;
  private mixLastAngle: number | null = null;
  private mixDirection: number | null = null;
  private mixSpoon: Phaser.GameObjects.Text | null = null;
  private mixProgressGraphics: Phaser.GameObjects.Graphics | null = null;
  private mixTraceGraphics: Phaser.GameObjects.Graphics | null = null;
  private mixLastPointer: { x: number; y: number } | null = null;

  private layerOffsets = [0, 0, 0];
  private layerScores: number[] = [];
  private placedLayers = new Set<number>();

  private icingProgress = 0;
  private icingQualityTotal = 0;
  private icingSamples = 0;
  private icingTracing = false;
  private icingGraphics: Phaser.GameObjects.Graphics | null = null;

  private topping: BakeryTopping | null = null;
  private finish: BakeryFinish | null = null;
  private judgement: MapleCakeJudgement | null = null;
  private shimmerPayout = 0;
  private chargedAdventure: string | null = null;
  private completedRun = false;
  private actionLocked = false;

  private level: BakingLevel = 'Classic';
  private best = 0;
  private returning = false;
  private get challenge() {
    return BAKING_CHALLENGES[this.level];
  }
  private get stirDistance() {
    return Math.PI * 2 * this.challenge.turns;
  }
  public preload() {
    if (!this.textures.exists(BAKING_TABLE))
      this.load.image(BAKING_TABLE, '/art/bakery/maple-table.webp');
  }
  public constructor() {
    super('MapleBakingActivityScene');
  }

  public create(data: MapleBakingSceneData = {}): void {
    this.miniGameSession = readMiniGameSession(data);
    this.returnScene =
      this.miniGameSession?.returnTarget.sceneKey ?? data.returnScene ?? 'VillageInteriorScene';
    this.mode = data.mode ?? 'repeatable';
    this.level = 'Classic';
    this.best = 0;
    this.returning = false;
    this.chargedAdventure = null;
    this.resetRun();

    if (this.mode === 'repeatable' && canApplyAdventureEffect(this.miniGameSession, 'shimmer')) {
      const service = getBrowserSaveService();
      const adventure = service.load()?.createdAt;
      if (!adventure || !new ShimmerEconomyService(service).spend(MAPLE_REPEAT_BAKE_COST)) {
        this.time.delayedCall(0, () => this.leaveActivity(false));
        return;
      }
      this.chargedAdventure = adventure;
      // A reload abandons the cake. A cached page can still resume it.
      const onPageHide = (event: PageTransitionEvent) => {
        if (!event.persisted) this.refundIncompleteBake();
      };
      globalThis.addEventListener('pagehide', onPageHide);
      this.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
        globalThis.removeEventListener('pagehide', onPageHide),
      );
    }

    this.cameras.main.setBackgroundColor('#6d4b62');
    this.createBackdrop();
    this.portraitCompanion = PortraitModalCompanion.create(
      'maple-baking',
      'Maple’s Wobbly Baking Table',
    );
    this.renderStage();
    const rotate = () => {
      const next = PortraitModalCompanion.create('maple-baking', 'Maple’s Wobbly Baking Table');
      this.portraitCompanion?.destroy();
      this.portraitCompanion = next;
      this.measureHolding = false;
      this.mixDragging = false;
      this.icingTracing = false;
      if (!this.actionLocked && !this.returning) this.renderStage();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, rotate);
    this.input.on('pointerup', this.handleGlobalPointerUp, this);
    this.input.on('pointermove', this.handleGlobalPointerMove, this);
    this.input.keyboard?.on('keydown-ESC', this.handleEscape, this);
    this.input.keyboard?.on('keydown-SPACE', this.handleSpaceDown, this);
    this.input.keyboard?.on('keyup-SPACE', this.handleSpaceUp, this);
    this.input.keyboard?.on('keydown-ENTER', this.handleEnter, this);
    this.input.keyboard?.on('keydown-LEFT', () => this.keyboardStir(-1));
    this.input.keyboard?.on('keydown-RIGHT', () => this.keyboardStir(1));
    this.input.keyboard?.on('keydown-ONE', () => this.chooseByIndex(0));
    this.input.keyboard?.on('keydown-TWO', () => this.chooseByIndex(1));
    this.input.keyboard?.on('keydown-THREE', () => this.chooseByIndex(2));

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, rotate);
      this.input.off('pointerup', this.handleGlobalPointerUp, this);
      this.input.off('pointermove', this.handleGlobalPointerMove, this);
      this.input.keyboard?.off('keydown-ESC', this.handleEscape, this);
      this.input.keyboard?.off('keydown-SPACE', this.handleSpaceDown, this);
      this.input.keyboard?.off('keyup-SPACE', this.handleSpaceUp, this);
      this.input.keyboard?.off('keydown-ENTER', this.handleEnter, this);
      this.input.keyboard?.removeAllListeners('keydown-LEFT');
      this.input.keyboard?.removeAllListeners('keydown-RIGHT');
      this.input.keyboard?.removeAllListeners('keydown-ONE');
      this.input.keyboard?.removeAllListeners('keydown-TWO');
      this.input.keyboard?.removeAllListeners('keydown-THREE');
      this.portraitCompanion?.destroy();
      this.portraitCompanion = null;
      this.body?.destroy(true);
      this.body = null;
    });
  }

  public update(_time: number, delta: number): void {
    if (this.stage !== 'measure' || !this.measureHolding) {
      return;
    }
    this.measureFill = Math.min(1, this.measureFill + delta * this.challenge.pour);
    this.drawMeasureMeter();
    if (this.measureFill >= 1) {
      this.finishMeasure();
    }
  }

  private resetRun(): void {
    this.stage = 'recipe';
    this.theme = null;
    this.ingredientIndex = 0;
    this.ingredientScores = [];
    this.measureFill = 0;
    this.measureHolding = false;
    this.mixDragging = false;
    this.mixTravel = 0;
    this.mixQualityTotal = 0;
    this.mixSamples = 0;
    this.mixLastAngle = null;
    this.mixDirection = null;
    this.mixLastPointer = null;
    this.layerOffsets = [0, 0, 0];
    this.layerScores = [];
    this.placedLayers.clear();
    this.icingProgress = 0;
    this.icingQualityTotal = 0;
    this.icingSamples = 0;
    this.icingTracing = false;
    this.topping = null;
    this.finish = null;
    this.judgement = null;
    this.shimmerPayout = 0;
    this.completedRun = false;
    this.actionLocked = false;
  }

  private createBackdrop(): void {
    const table = this.add
      .image(640, 360, BAKING_TABLE)
      .setDisplaySize(1280, 720)
      .setName('h3-r2-baking-panel');
    table.setVisible(this.textures.exists(BAKING_TABLE));
    this.createRoundedPanel(640, 104, 848, 182, 0xfff5df, 0xa45360).setDepth(2);
    this.add
      .text(GAME_WIDTH / 2, 52, 'Maple’s Wobbly Baking Table', {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '30px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(3);

    this.add
      .text(
        GAME_WIDTH / 2,
        88,
        this.mode === 'quest'
          ? 'First cake is on Maple. Make it wonderfully wobbly.'
          : this.isSandboxSession()
            ? 'Practice bake   •   Free to play   •   Adventure stays unchanged'
            : `Ingredients cost ${formatShimmers(MAPLE_REPEAT_BAKE_COST)}. Better cakes earn more back.`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '15px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5)
      .setDepth(3);
  }

  private selectLevel(level: BakingLevel) {
    if (this.stage !== 'recipe') return;
    this.level = level;
    this.renderStage();
  }

  private renderStage(): void {
    if (this.body) for (const child of this.body.list) this.tweens.killTweensOf(child);
    this.body?.destroy(true);
    this.body = this.add.container(0, 0).setDepth(10);
    this.measureMeterGraphics = null;
    this.measureValueText = null;
    this.mixSpoon = null;
    this.mixProgressGraphics = null;
    this.mixTraceGraphics = null;
    this.mixLastPointer = null;
    this.icingGraphics = null;
    this.actionLocked = false;

    if (this.stage !== 'result')
      this.createRoundedButton(
        152,
        666,
        235,
        58,
        this.exitLabel(),
        () => this.leaveActivity(true),
        this.body,
      );
    if (this.stage === 'recipe') {
      this.renderRecipeStage();
    } else if (this.stage === 'measure') {
      this.renderMeasureStage();
    } else if (this.stage === 'mix') {
      this.renderMixStage();
    } else if (this.stage === 'stack') {
      this.renderStackStage();
    } else if (this.stage === 'icing') {
      this.renderIcingStage();
    } else if (this.stage === 'decorate') {
      this.renderDecorateStage();
    } else {
      this.renderResult();
    }
  }

  private renderStageHeader(title: string, instruction: string, step: string): void {
    const stepPill = this.createRoundedPanel(156, 142, 155, 48, UI_COLOURS.lavender, 0xb78ed0);
    const stepText = this.add
      .text(156, 142, step, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const heading = this.add
      .text(GAME_WIDTH / 2, 128, title, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '25px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName(`h3-r2-baking-stage:${this.stage}`);
    const note = this.add
      .text(GAME_WIDTH / 2, 166, instruction, {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 760 },
      })
      .setOrigin(0.5);
    this.body?.add([stepPill, stepText, heading, note]);
  }

  private renderRecipeStage(): void {
    this.renderStageHeader(
      'Choose Maple’s recipe',
      'Choose how to bake below, then tap a recipe.',
      'RECIPE',
    );

    BAKING_LEVELS.forEach((level, index) => {
      const x = 420 + 220 * index;
      const selected = level === this.level;
      const plate = this.createRoundedPanel(
        x,
        246,
        204,
        64,
        selected ? 0x64396f : 0xfff8e4,
        selected ? 0xf8c453 : 0xb17054,
      );
      const { label, hit } = createLabelledUiAction(
        this,
        x,
        246,
        204,
        64,
        (selected ? '✓ ' : '') + level,
        () => this.selectLevel(level),
        'baking-level:' + level,
      );
      label.setFontSize('22px').setColor(selected ? '#fff8df' : '#47284b');
      this.body?.add([plate, label, hit]);
    });
    const lesson = this.add
      .text(640, 592, this.challenge.hint, {
        fontFamily: UI_FONT,
        fontStyle: 'bold',
        fontSize: '21px',
        color: UI_COLOURS.ink,
      })
      .setOrigin(0.5)
      .setName('baking-help');
    this.body?.add(lesson);
    RECIPES.forEach((recipe, index) => {
      const x = 320 + index * 320;
      this.createChoiceCard(
        x,
        428,
        296,
        256,
        `h3-r2-baking-recipe:${recipe.value}`,
        recipe.label,
        recipe.recipeLine,
        recipe.colour,
        () => this.chooseRecipe(recipe.value),
      );
    });

    this.portraitCompanion?.setHeader(
      '📖 Choose a recipe',
      this.level + ' • ' + this.challenge.hint,
    );
    this.portraitCompanion?.setCards(
      RECIPES.map((recipe) => ({
        id: recipe.value,
        title: `${recipe.icon} ${recipe.label}`,
        description: recipe.recipeLine,
      })),
    );
    this.portraitCompanion?.setActionGroups([
      {
        id: 'difficulty',
        actions: BAKING_LEVELS.map((level) => ({
          id: 'level-' + level,
          label: (level === this.level ? '✓ ' : '') + level,
          onPress: () => this.selectLevel(level),
        })),
      },
      {
        id: 'recipes',
        actions: RECIPES.map((recipe) => ({
          id: `recipe-${recipe.value}`,
          label: `${recipe.icon} Make ${recipe.label}`,
          onPress: () => this.chooseRecipe(recipe.value),
        })),
      },
      this.portraitExitGroup(),
    ]);
  }

  private chooseRecipe(theme: BakeryCakeTheme): void {
    if (this.stage !== 'recipe' || this.actionLocked) {
      return;
    }
    this.theme = theme;
    this.stage = 'measure';
    this.renderStage();
  }

  private renderMeasureStage(): void {
    const recipe = recipeFor(this.theme);
    const ingredient = INGREDIENTS[this.ingredientIndex];
    if (!recipe || !ingredient) {
      return;
    }

    this.renderStageHeader(
      'Measure the ingredients',
      'Hold the ingredient to pour. Let go at the line.',
      `MEASURE ${this.ingredientIndex + 1}/3`,
    );

    const recipeCard = this.createRoundedPanel(
      GAME_WIDTH / 2,
      236,
      650,
      72,
      0xfffbef,
      recipe.colour,
    );
    const recipeText = this.add
      .text(GAME_WIDTH / 2, 236, `${recipe.icon} ${recipe.label}   •   ${recipe.recipeLine}`, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 600 },
      })
      .setOrigin(0.5);
    this.body?.add([recipeCard, recipeText]);

    const jar = this.createRoundedPanel(
      GAME_WIDTH / 2 - 210,
      420,
      190,
      190,
      0xfffbef,
      ingredient.colour,
    );
    const jarIcon = this.add
      .text(GAME_WIDTH / 2 - 210, 382, ingredient.icon, {
        fontFamily: UI_FONT,
        fontSize: '54px',
      })
      .setOrigin(0.5);
    const jarLabel = this.add
      .text(GAME_WIDTH / 2 - 210, 450, ingredient.label, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5);
    const holdLabel = this.add
      .text(GAME_WIDTH / 2 - 210, 486, 'HOLD TO POUR', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    const hit = this.add
      .rectangle(GAME_WIDTH / 2 - 210, 420, 205, 205, 0xffffff, 0.001)
      .setAlpha(0.001)
      .setInteractive({ useHandCursor: true })
      .setName(`h3-r2-baking-measure:${ingredient.id}`)
      .setData('activity-owned-audio', true);
    hit.on('pointerdown', () => this.startMeasure());

    this.measureMeterGraphics = this.add.graphics();
    this.measureValueText = this.add
      .text(GAME_WIDTH / 2 + 190, 515, '', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.drawMeasureMeter();

    const target = recipe.targets[this.ingredientIndex] ?? 0.5;
    const tip = this.add
      .text(
        GAME_WIDTH / 2 + 190,
        561,
        `Previous accuracy ${
          this.ingredientScores.map((score) => `${Math.round(score)}%`).join(' · ') ||
          'first ingredient'
        }`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '15px',
          align: 'center',
        },
      )
      .setOrigin(0.5);
    tip.setData('target', target);

    this.body?.add([
      jar,
      jarIcon,
      jarLabel,
      holdLabel,
      hit,
      this.measureMeterGraphics,
      this.measureValueText,
      tip,
    ]);

    if (this.level === 'Guided') {
      this.createRoundedButton(
        492,
        626,
        228,
        60,
        'Add a little',
        () => this.nudgeMeasure(0.05),
        this.body,
      );
      this.createRoundedButton(
        766,
        626,
        228,
        60,
        'Lock measure',
        () => this.finishMeasure(),
        this.body,
      );
    }
    this.portraitCompanion?.setHeader(
      `${ingredient.icon} Measure ${ingredient.label}`,
      'Tap Pour to add a little, then Lock measure when you are close to the recipe mark.',
    );
    this.portraitCompanion?.setCards([
      {
        id: 'measure',
        title: `${recipe.icon} ${recipe.label}`,
        description: 'Aim for ' + Math.round(target * 100) + '% • ' + recipe.recipeLine,
        badge: `${Math.round(this.measureFill * 100)}% full`,
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'measure',
        actions: [
          { id: 'pour', label: '🥄 Pour a little', onPress: () => this.nudgeMeasure(0.09) },
          { id: 'lock', label: '✓ Lock measure', onPress: () => this.finishMeasure() },
        ],
      },
      this.portraitExitGroup(),
    ]);
  }

  private startMeasure(): void {
    if (this.stage !== 'measure' || this.measureHolding || this.actionLocked) {
      return;
    }
    this.measureHolding = true;
  }

  private handleGlobalPointerUp(): void {
    if (this.stage === 'measure' && this.measureHolding) {
      this.finishMeasure();
      return;
    }
    if (this.stage === 'mix') {
      this.mixDragging = false;
      this.mixLastAngle = null;
      this.mixLastPointer = null;
    }
    if (this.stage === 'icing') {
      this.icingTracing = false;
    }
  }

  private nudgeMeasure(amount: number): void {
    if (this.stage !== 'measure') {
      return;
    }
    if (this.actionLocked) return;
    this.measureFill = Math.min(1, this.measureFill + amount);
    this.drawMeasureMeter();
    this.renderPortraitMeasureState();
  }

  private finishMeasure(): void {
    if (this.stage !== 'measure' || this.actionLocked) {
      return;
    }
    this.measureHolding = false;
    const recipe = recipeFor(this.theme);
    if (!recipe) {
      return;
    }

    const target = recipe.targets[this.ingredientIndex] ?? 0.5;
    const error = Math.abs(this.measureFill - target);
    const score = Math.max(0, Math.round(100 - error * 220));
    this.ingredientScores.push(score);
    playActivitySfx('craft-action');
    this.ingredientIndex += 1;
    this.measureFill = 0;

    if (this.ingredientIndex >= INGREDIENTS.length) {
      this.actionLocked = true;
      this.time.delayedCall(180, () => {
        this.stage = 'mix';
        this.renderStage();
      });
      return;
    }
    this.renderStage();
  }

  private drawMeasureMeter(): void {
    const recipe = recipeFor(this.theme);
    if (!recipe || !this.measureMeterGraphics) {
      return;
    }
    const target = recipe.targets[this.ingredientIndex] ?? 0.5;
    const x = GAME_WIDTH / 2 + 88;
    const y = 330;
    const width = 205;
    const height = 175;
    const fillHeight = height * this.measureFill;
    const targetY = y + height - height * target;

    this.measureMeterGraphics.clear();
    this.measureMeterGraphics.fillStyle(0xeadde7, 1);
    this.measureMeterGraphics.fillRoundedRect(x, y, width, height, 24);
    this.measureMeterGraphics.lineStyle(4, 0xb78ed0, 1);
    this.measureMeterGraphics.strokeRoundedRect(x, y, width, height, 24);
    this.measureMeterGraphics.fillStyle(0xf4c98d, 0.94);
    this.measureMeterGraphics.fillRoundedRect(
      x + 10,
      y + height - fillHeight,
      width - 20,
      Math.max(0, fillHeight - 4),
      Math.min(15, Math.max(0, (fillHeight - 4) / 2)),
    );
    this.measureMeterGraphics.lineStyle(6, 0xd69b35, 1);
    this.measureMeterGraphics.lineBetween(x - 12, targetY, x + width + 12, targetY);
    this.measureMeterGraphics.fillStyle(0xfff7dd, 1);
    this.measureMeterGraphics.fillCircle(x + width + 24, targetY, 10);

    this.measureMeterGraphics
      .fillStyle(0x753d50)
      .fillTriangle(
        x + width + 12,
        targetY,
        x + width + 30,
        targetY - 10,
        x + width + 30,
        targetY + 10,
      );
    this.measureValueText?.setText(
      Math.round(this.measureFill * 100) + '% full   •   Aim for ' + Math.round(target * 100) + '%',
    );
  }

  private renderPortraitMeasureState(): void {
    const recipe = recipeFor(this.theme);
    const ingredient = INGREDIENTS[this.ingredientIndex];
    if (!recipe || !ingredient) {
      return;
    }
    this.portraitCompanion?.setCards([
      {
        id: 'measure',
        title: `${ingredient.icon} ${ingredient.label}`,
        description:
          'Aim for ' +
          Math.round(recipe.targets[this.ingredientIndex] * 100) +
          '% at the gold mark.',
        badge: `${Math.round(this.measureFill * 100)}% full`,
      },
    ]);
  }

  private renderMixStage(): void {
    this.renderStageHeader(
      'Stir the batter',
      'Follow the ring in one direction. ' +
        this.challenge.turns +
        (this.challenge.turns === 1 ? ' full turn.' : ' full turns.'),
      'STIR',
    );

    const bowl = this.add.graphics();
    bowl.fillStyle(0x84444a, 0.2).fillEllipse(650, 442, 388, 230);
    bowl.fillStyle(0x71455c).fillEllipse(640, 430, 376, 223);
    bowl.fillStyle(0x5eadb7).fillEllipse(640, 424, 367, 220);
    bowl.fillStyle(0xb9e8da).fillEllipse(640, 417, 371, 212);
    bowl.fillStyle(0xfffaf0, 1);
    bowl.lineStyle(7, 0xca8979, 1);
    bowl.fillEllipse(MIX_CENTRE.x, MIX_CENTRE.y, 380, 210);
    bowl.strokeEllipse(MIX_CENTRE.x, MIX_CENTRE.y, 380, 210);
    bowl.fillStyle(0xb06455).fillEllipse(640, 390, 325, 181);
    bowl.fillStyle(0xf0ba65).fillEllipse(640, 396, 316, 170);
    bowl.fillStyle(0xffdda0, 1);
    bowl.fillEllipse(MIX_CENTRE.x, MIX_CENTRE.y, 300, 156);

    for (let i = 0; i < 14; i++)
      bowl
        .fillStyle(0xfff7d8, 0.9)
        .fillCircle(640 + Math.cos(i * 1.4) * 63, 388 + Math.sin(i * 1.4) * 24, 2 + (i % 4));
    if (this.level === 'Guided')
      this.createRoundedButton(
        970,
        420,
        195,
        62,
        'Stir a little',
        () => this.keyboardStir(1),
        this.body,
      );
    const guide = this.add.graphics();
    guide.lineStyle(14, 0xd3a8ec, 0.2);
    guide.strokeEllipse(MIX_CENTRE.x, MIX_CENTRE.y, MIX_RADIUS_X * 2, MIX_RADIUS_Y * 2);
    guide.lineStyle(4, 0xb47bd0, 0.9);
    guide.strokeEllipse(MIX_CENTRE.x, MIX_CENTRE.y, MIX_RADIUS_X * 2, MIX_RADIUS_Y * 2);

    const hit = this.add
      .ellipse(MIX_CENTRE.x, MIX_CENTRE.y, 330, 190, 0xffffff, 0.001)
      .setAlpha(0.001)
      .setInteractive({ useHandCursor: true })
      .setName('h3-r2-baking-mix-bowl')
      .setData('activity-owned-audio', true);
    hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => this.startMixTrace(pointer));

    this.mixSpoon = this.add
      .text(MIX_CENTRE.x + MIX_RADIUS_X, MIX_CENTRE.y, '🥄', {
        fontFamily: UI_FONT,
        fontSize: '48px',
      })
      .setOrigin(0.5);
    this.mixProgressGraphics = this.add.graphics();
    this.mixTraceGraphics = this.add.graphics();
    this.drawMixProgress();

    const hint = this.createRoundedPanel(GAME_WIDTH / 2, 575, 520, 54, 0xfffbef, 0xd8b4e5);
    const hintText = this.add
      .text(GAME_WIDTH / 2, 575, 'Mouse/touch: trace the ring   •   Keyboard: LEFT / RIGHT', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    this.body?.add([
      bowl,
      guide,
      hit,
      this.mixTraceGraphics,
      this.mixSpoon,
      this.mixProgressGraphics,
      hint,
      hintText,
    ]);

    this.portraitCompanion?.setHeader(
      '🥣 Stir the batter',
      'Keep moving around the bowl. There is no timer and you cannot fail.',
    );
    this.portraitCompanion?.setCards([
      {
        id: 'mix',
        title: 'Stirring progress',
        description: 'Smooth circles give the best wobble.',
        badge: `${Math.round((this.mixTravel / this.stirDistance) * 100)}%`,
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'mix',
        actions: [
          { id: 'left', label: '↶ Stir left', onPress: () => this.keyboardStir(-1) },
          { id: 'right', label: '↷ Stir right', onPress: () => this.keyboardStir(1) },
        ],
      },
      this.portraitExitGroup(),
    ]);
  }

  private startMixTrace(pointer: Phaser.Input.Pointer): void {
    if (this.stage !== 'mix') {
      return;
    }
    this.mixDragging = true;
    this.mixLastAngle = this.mixPointerAngle(pointer.x, pointer.y);
    this.mixLastPointer = { x: pointer.x, y: pointer.y };
    this.mixTraceGraphics?.clear();
    this.mixTraceGraphics?.fillStyle(0xf1b6ca, 0.9);
    this.mixTraceGraphics?.fillCircle(pointer.x, pointer.y, 6);
    this.positionMixSpoon(pointer.x, pointer.y);
  }

  private handleGlobalPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.stage === 'mix' && this.mixDragging) {
      this.traceMix(pointer);
    }
  }

  private traceMix(pointer: Phaser.Input.Pointer): void {
    if (this.stage !== 'mix' || !this.mixDragging || this.actionLocked) {
      return;
    }

    this.drawLiveMixTrace(pointer.x, pointer.y);
    this.positionMixSpoon(pointer.x, pointer.y);

    const angle = this.mixPointerAngle(pointer.x, pointer.y);
    if (this.mixLastAngle === null) {
      this.mixLastAngle = angle;
      return;
    }

    const delta = Phaser.Math.Angle.Wrap(angle - this.mixLastAngle);
    if (Math.abs(delta) > 0.95) {
      this.mixLastAngle = angle;
      return;
    }

    const normalisedRadius = this.mixNormalisedRadius(pointer.x, pointer.y);
    const radialQuality = Math.max(0, 1 - Math.abs(normalisedRadius - 1) / 0.65);
    const direction = delta === 0 ? 0 : Math.sign(delta);
    if (this.mixDirection === null && direction !== 0) {
      this.mixDirection = direction;
    }
    const directionQuality =
      direction === 0 || this.mixDirection === null || direction === this.mixDirection ? 1 : 0.6;

    this.addMixMovement(Math.abs(delta), radialQuality * directionQuality);
    this.mixLastAngle = angle;
  }

  private mixPointerAngle(x: number, y: number): number {
    return Math.atan2((y - MIX_CENTRE.y) / MIX_RADIUS_Y, (x - MIX_CENTRE.x) / MIX_RADIUS_X);
  }

  private mixNormalisedRadius(x: number, y: number): number {
    const dx = (x - MIX_CENTRE.x) / MIX_RADIUS_X;
    const dy = (y - MIX_CENTRE.y) / MIX_RADIUS_Y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private drawLiveMixTrace(x: number, y: number): void {
    const previous = this.mixLastPointer;
    if (previous && this.mixNormalisedRadius(x, y) <= 1.55) {
      this.mixTraceGraphics?.lineStyle(10, 0xf1b6ca, 0.78);
      this.mixTraceGraphics?.lineBetween(previous.x, previous.y, x, y);
    }
    this.mixLastPointer = { x, y };
  }

  private keyboardStir(direction: number): void {
    if (this.stage !== 'mix' || this.actionLocked) {
      return;
    }
    if (this.mixDirection === null) {
      this.mixDirection = direction;
    }
    const quality = this.mixDirection === direction ? 0.88 : 0.6;
    this.addMixMovement(Math.PI / 6, quality);
    const angle = this.mixTravel * direction;
    this.positionMixSpoon(
      MIX_CENTRE.x + Math.cos(angle) * MIX_RADIUS_X,
      MIX_CENTRE.y + Math.sin(angle) * MIX_RADIUS_Y,
    );
  }

  private addMixMovement(distance: number, quality: number): void {
    this.mixTravel = Math.min(this.stirDistance, this.mixTravel + distance);
    this.mixQualityTotal += quality;
    this.mixSamples += 1;
    this.drawMixProgress();

    if (this.mixTravel >= this.stirDistance - 0.0001) {
      playActivitySfx('craft-action');
      this.actionLocked = true;
      this.mixDragging = false;
      this.time.delayedCall(180, () => {
        this.stage = 'stack';
        this.renderStage();
      });
    }
  }

  private positionMixSpoon(x: number, y: number): void {
    this.mixSpoon?.setPosition(x, y);
  }

  private drawMixProgress(): void {
    if (!this.mixProgressGraphics) {
      return;
    }
    const progress = Phaser.Math.Clamp(this.mixTravel / this.stirDistance, 0, 1);
    this.mixProgressGraphics.clear();
    this.mixProgressGraphics.lineStyle(10, 0x1d856e, 0.95);
    this.mixProgressGraphics.beginPath();
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * progress;
    const steps = Math.max(2, Math.ceil(64 * progress));
    for (let step = 0; step <= steps; step += 1) {
      const angle = Phaser.Math.Linear(startAngle, endAngle, step / steps);
      const x = MIX_CENTRE.x + Math.cos(angle) * (MIX_RADIUS_X + 12);
      const y = MIX_CENTRE.y + Math.sin(angle) * (MIX_RADIUS_Y + 8);
      if (step === 0) {
        this.mixProgressGraphics.moveTo(x, y);
      } else {
        this.mixProgressGraphics.lineTo(x, y);
      }
    }
    this.mixProgressGraphics.strokePath();
    if (this.mixSamples > 0)
      this.portraitCompanion?.setCards([
        {
          id: 'mix',
          title: 'Stirring progress',
          description: 'Keep going in one direction.',
          badge: Math.round(progress * 100) + '%',
        },
      ]);
  }

  private renderStackStage(): void {
    const nextLayer = this.placedLayers.size;
    this.renderStageHeader(
      'Build the wobble',
      nextLayer < 3
        ? `Drag Layer ${nextLayer + 1} onto its glowing wobble zone. Layers must be built from the bottom up.`
        : 'The wobble is stacked.',
      'STACK',
    );

    this.drawCakeStand(GAME_WIDTH / 2, 564);
    const targetOffsets = [-24, 28, -18] as const;
    const targetYs = [520, 456, 392] as const;
    const trayX = 250;
    const trayYs = [330, 415, 500] as const;

    targetOffsets.forEach((offset, index) => {
      if (this.placedLayers.has(index)) {
        this.drawPlacedLayer(
          index,
          GAME_WIDTH / 2 + this.layerOffsets[index],
          targetYs[index] ?? 0,
        );
        return;
      }

      const targetX = GAME_WIDTH / 2 + offset;
      const targetY = targetYs[index] ?? 0;
      const isCurrentLayer = index === nextLayer;

      if (isCurrentLayer) {
        const zone = this.add.graphics();
        zone.fillStyle(0xd9b9ed, 0.2);
        zone.lineStyle(5, 0xb47bd0, 0.9);
        zone.fillRoundedRect(targetX - 112, targetY - 32, 224, 64, 26);
        zone.strokeRoundedRect(targetX - 112, targetY - 32, 224, 64, 26);
        if (this.level === 'Expert')
          zone.lineStyle(4, 0x6d3973).strokeRoundedRect(targetX - 60, targetY - 36, 120, 72, 12);
        this.body?.add(zone);
      }

      this.createDraggableLayer(
        index,
        trayX,
        trayYs[index] ?? 330,
        targetX,
        targetY,
        isCurrentLayer,
      );
    });

    const progress = this.add
      .text(
        GAME_WIDTH / 2,
        682,
        nextLayer < 3
          ? `${this.placedLayers.size}/3 placed • Layer ${nextLayer + 1} is next`
          : '3/3 sponge layers placed',
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
        },
      )
      .setOrigin(0.5);
    this.body?.add(progress);

    this.portraitCompanion?.setHeader(
      '🍰 Build the wobble',
      nextLayer < 3
        ? `Drag Layer ${nextLayer + 1} into the glowing zone. Later layers stay locked until they have support.`
        : 'The three layers are stacked.',
    );
    this.portraitCompanion?.setCards([
      {
        id: 'stack',
        title: 'Cake stack',
        description:
          'Drag the sponge layers onto the cake in order. Tapping a layer will not place it.',
        badge: `${this.placedLayers.size}/3`,
      },
    ]);
    this.portraitCompanion?.setActionGroups([this.portraitExitGroup()]);
  }

  private createDraggableLayer(
    index: number,
    startX: number,
    startY: number,
    targetX: number,
    targetY: number,
    enabled: boolean,
  ): void {
    const shadow = this.add.graphics();
    shadow.fillStyle(0x7b5268, enabled ? 0.18 : 0.08);
    shadow.fillRoundedRect(-106, -22, 212, 52, 22);

    const sponge = this.add.graphics();
    paintSponge(sponge, 0, 0, 216, this.theme ?? 'sunshine', index);
    if (!enabled) sponge.setAlpha(0.65);
    sponge.fillStyle(0xfffbe9, 0.94).fillRoundedRect(-99, -16, 198, 34, 14);
    const icon = this.add
      .text(0, 0, enabled ? `↔ Drag Layer ${index + 1}` : `🔒 Layer ${index + 1}`, {
        color: enabled ? UI_COLOURS.ink : UI_COLOURS.mutedInk,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const layer = this.add
      .container(startX, startY, [shadow, sponge, icon])
      .setSize(216, 64)
      .setName(`h3-r2-baking-layer:${index + 1}`)
      .setData('activity-owned-audio', true);

    if (enabled) {
      layer.setInteractive({ useHandCursor: true });
      this.input.setDraggable(layer);
      layer.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number, dragY: number) => {
        layer.setPosition(dragX, dragY);
      });
      layer.on('dragend', () => {
        const accepted = this.placeLayer(index, layer.x, layer.y, targetX, targetY);
        if (!accepted && layer.active) {
          icon.setText(`↩ Try the glowing zone`);
          this.tweens.add({
            targets: layer,
            x: startX,
            y: startY,
            duration: 180,
            ease: 'Sine.easeOut',
            onComplete: () => {
              if (layer.active) {
                icon.setText(`↔ Drag Layer ${index + 1}`);
              }
            },
          });
        }
      });
    } else {
      layer.setAlpha(0.58);
    }

    this.body?.add(layer);
  }

  private placeLayer(
    index: number,
    droppedX: number,
    droppedY: number,
    targetX: number,
    targetY: number,
  ): boolean {
    if (
      this.stage !== 'stack' ||
      this.placedLayers.has(index) ||
      index !== this.placedLayers.size ||
      this.actionLocked
    ) {
      return false;
    }

    const withinDropZone =
      Math.abs(droppedX - targetX) <= this.challenge.dropX &&
      Math.abs(droppedY - targetY) <= this.challenge.dropY;
    if (!withinDropZone) {
      return false;
    }

    const distance = Phaser.Math.Distance.Between(droppedX, droppedY, targetX, targetY);
    const score = Math.max(0, Math.round(100 - distance * 0.9));
    this.layerScores[index] = score;
    this.layerOffsets[index] = Phaser.Math.Clamp(droppedX - GAME_WIDTH / 2, -58, 58);
    this.placedLayers.add(index);
    playActivitySfx('craft-action');

    if (this.placedLayers.size >= 3) {
      this.actionLocked = true;
      this.time.delayedCall(180, () => {
        this.stage = 'icing';
        this.renderStage();
      });
      return true;
    }

    this.renderStage();
    return true;
  }

  private renderIcingStage(): void {
    this.renderStageHeader(
      'Pipe the icing',
      'Trace the wavy guide from left to right. You can lift and continue if you need to.',
      'ICE',
    );

    this.drawCakePreview(GAME_WIDTH / 2, 492);

    const guide = this.add.graphics();
    guide.lineStyle(15, 0x582773, 0.87);
    guide.beginPath();
    for (let x = ICING_LEFT; x <= ICING_RIGHT; x += 8) {
      const y = this.icingGuideY(x);
      if (x === ICING_LEFT) {
        guide.moveTo(x, y);
      } else {
        guide.lineTo(x, y);
      }
    }
    guide.strokePath();

    this.icingGraphics = this.add.graphics();
    this.drawIcingTrace();

    const hit = this.add
      .rectangle(GAME_WIDTH / 2, ICING_CENTRE_Y, 520, 150, 0xffffff, 0.001)
      .setAlpha(0.001)
      .setInteractive({ useHandCursor: true })
      .setName('h3-r2-baking-icing-trace')
      .setData('activity-owned-audio', true);
    hit.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.icingTracing = true;
      this.traceIcing(pointer);
    });
    hit.on('pointermove', (pointer: Phaser.Input.Pointer) => this.traceIcing(pointer));

    const hint = this.createRoundedPanel(GAME_WIDTH / 2, 605, 514, 60, 0xfffbef, 0xd8b4e5);
    const hintText = this.add
      .text(GAME_WIDTH / 2, 605, 'Start at the bead • Tap here for a guided step', {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const help = this.add
      .rectangle(640, 605, 514, 60, 0, 0)
      .setInteractive({ useHandCursor: true })
      .setName('baking-trace-step')
      .setData('activity-owned-audio', true);
    help.on('pointerdown', () => this.keyboardIcing());
    this.body?.add([guide, this.icingGraphics, hit, hint, hintText, help]);

    this.portraitCompanion?.setHeader(
      '🧁 Pipe the icing',
      'Follow the wavy guide. A guided trace is available here too.',
    );
    this.portraitCompanion?.setCards([
      {
        id: 'icing',
        title: 'Icing trail',
        description: 'Keep going until the whole cake is iced.',
        badge: `${Math.round(this.icingProgress * 100)}%`,
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'icing',
        actions: [
          { id: 'trace', label: '🧁 Continue guided trace', onPress: () => this.keyboardIcing() },
        ],
      },
      this.portraitExitGroup(),
    ]);
  }

  private traceIcing(pointer: Phaser.Input.Pointer): void {
    if (this.stage !== 'icing' || !this.icingTracing || this.actionLocked) {
      return;
    }
    const x = Phaser.Math.Clamp(pointer.x, ICING_LEFT, ICING_RIGHT);
    const progress = (x - ICING_LEFT) / (ICING_RIGHT - ICING_LEFT);
    const next = advanceIcing(
      this.icingProgress,
      progress,
      pointer.y - this.icingGuideY(x),
      this.level,
    );
    if (!next) return;
    this.icingProgress = next.progress;
    this.icingQualityTotal += next.quality;
    this.icingSamples += 1;
    this.drawIcingTrace();
    this.checkIcingComplete();
  }

  private keyboardIcing(): void {
    if (this.stage !== 'icing' || this.actionLocked) {
      return;
    }
    this.icingProgress = Math.min(1, this.icingProgress + 0.1);
    this.portraitCompanion?.setCards([
      {
        id: 'icing',
        title: 'Icing trail',
        description: 'Follow the bead to the end.',
        badge: Math.round(this.icingProgress * 100) + '%',
      },
    ]);
    this.icingQualityTotal += 0.84;
    this.icingSamples += 1;
    this.drawIcingTrace();
    this.checkIcingComplete();
  }

  private icingGuideY(x: number): number {
    const normalised = (x - ICING_LEFT) / (ICING_RIGHT - ICING_LEFT);
    return ICING_CENTRE_Y + Math.sin(normalised * Math.PI * this.challenge.waves) * 28;
  }

  private drawIcingTrace(): void {
    if (!this.icingGraphics) {
      return;
    }
    const recipe = recipeFor(this.theme);
    const colour = recipe?.colour ?? UI_COLOURS.blush;
    const endX = Phaser.Math.Linear(ICING_LEFT, ICING_RIGHT, this.icingProgress);

    this.icingGraphics.clear();
    this.icingGraphics.lineStyle(9, colour, 1);
    this.icingGraphics.beginPath();
    for (let x = ICING_LEFT; x <= endX; x += 8) {
      const y = this.icingGuideY(x);
      if (x === ICING_LEFT) {
        this.icingGraphics.moveTo(x, y);
      } else {
        this.icingGraphics.lineTo(x, y);
      }
    }
    this.icingGraphics.strokePath();
    this.icingGraphics.fillStyle(0x4e1d5c).fillCircle(endX, this.icingGuideY(endX), 18);
    this.icingGraphics.fillStyle(0xffdf50).fillCircle(endX, this.icingGuideY(endX), 13);
    this.icingGraphics
      .fillStyle(0x4e1d5c)
      .fillTriangle(
        endX - 4,
        this.icingGuideY(endX) - 7,
        endX + 7,
        this.icingGuideY(endX),
        endX - 4,
        this.icingGuideY(endX) + 7,
      );
  }

  private checkIcingComplete(): void {
    if (this.icingProgress < 0.99 || this.actionLocked) {
      return;
    }
    this.actionLocked = true;
    playActivitySfx('craft-action');
    this.time.delayedCall(180, () => {
      this.stage = 'decorate';
      this.renderStage();
    });
  }

  private renderDecorateStage(): void {
    const choosingTopping = this.topping === null;
    this.renderStageHeader(
      choosingTopping ? 'Choose a topping' : 'Add the finishing touch',
      choosingTopping
        ? 'Decoration is yours. Pick whatever looks most delicious.'
        : 'One final flourish, then Cinnamon will judge the wobble.',
      'DECORATE',
    );

    this.drawCakePreview(GAME_WIDTH / 2, 505);
    const choices = choosingTopping ? TOPPINGS : FINISHES;
    choices.forEach((choice, index) => {
      const x = 330 + index * 310;
      this.createChoiceCard(
        x,
        275,
        250,
        112,
        choosingTopping
          ? `h3-r2-baking-topping:${choice.value}`
          : `h3-r2-baking-finish:${choice.value}`,
        choice.label,
        '',
        choice.colour,
        () => {
          if (choosingTopping) {
            this.applyTopping(choice.value as BakeryTopping);
          } else {
            this.applyFinish(choice.value as BakeryFinish);
          }
        },
      );
    });

    this.renderPortraitDecorate();
  }

  private applyTopping(topping: BakeryTopping): void {
    if (this.stage !== 'decorate' || this.topping !== null || this.actionLocked) {
      return;
    }
    this.topping = topping;
    playActivitySfx('craft-action');
    this.renderStage();
  }

  private applyFinish(finish: BakeryFinish): void {
    if (this.stage !== 'decorate' || this.topping === null || this.actionLocked) {
      return;
    }
    this.finish = finish;
    this.completeRun();
  }

  private stationScores() {
    return {
      ingredients: average(this.ingredientScores),
      mixing: (100 * this.mixQualityTotal) / Math.max(this.mixSamples, 1),
      stacking: average(this.layerScores),
      icing: (100 * this.icingQualityTotal) / Math.max(this.icingSamples, 1),
    };
  }
  private completeRun(): void {
    if (!this.theme || !this.topping || !this.finish || this.actionLocked) {
      return;
    }
    this.actionLocked = true;

    this.judgement = judgeMapleCake(this.stationScores());

    const saveService = getBrowserSaveService();
    if (this.mode === 'quest') {
      runMiniGameAdventureEffect(this.miniGameSession, 'quest', () =>
        completeMapleQuestCake(saveService, this.theme!),
      );
    } else {
      runMiniGameAdventureEffect(this.miniGameSession, 'activity-progress', () =>
        recordMapleBakingCake(saveService, this.theme!),
      );
      if (canApplyAdventureEffect(this.miniGameSession, 'shimmer')) {
        this.shimmerPayout = this.judgement.shimmerPayout;
        new ShimmerEconomyService(saveService).earn(this.shimmerPayout);
      } else {
        this.shimmerPayout = 0;
      }
      this.chargedAdventure = null;
    }

    this.best = Math.max(this.best, this.judgement.score);
    this.completedRun = true;
    this.stage = 'result';
    playActivitySfx('activity-success');
    if (!isReducedMotionEnabled()) this.cameras.main.flash(120, 255, 236, 190, false);
    this.time.delayedCall(120, () => this.renderStage());
  }

  private renderResult(): void {
    const judgement = this.judgement;
    const outcome =
      BAKERY_OUTCOMES.find((candidate) => candidate.theme === this.theme) ?? BAKERY_OUTCOMES[0];
    if (!judgement || !outcome) {
      return;
    }

    const badge = this.createRoundedPanel(GAME_WIDTH / 2, 166, 470, 78, UI_COLOURS.gold, 0xd69b35);
    const title = this.add
      .text(GAME_WIDTH / 2, 151, `${outcome.icon} ${judgement.ratingLabel}`, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '27px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setName('h3-r2-baking-result');
    const score = this.add
      .text(GAME_WIDTH / 2, 186, `Wobble Score: ${judgement.score}/100`, {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '17px',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);

    const cake = this.drawCakePreview(440, 407, true);
    const scores = this.stationScores();
    const tip = bakingTip(scores);
    const summary = this.createRoundedPanel(843, 364, 415, 258, 0xfffbef, 0xcf7a67);
    const rows = [
      this.level + '    •    Best this visit ' + this.best,
      'Measure ' +
        Math.round(scores.ingredients) +
        '%   •   Stir ' +
        Math.round(scores.mixing) +
        '%',
      'Stack ' + Math.round(scores.stacking) + '%   •   Ice ' + Math.round(scores.icing) + '%',
      '',
      tip,
    ];
    const report = this.add
      .text(843, 364, rows.join('\n'), {
        fontFamily: UI_FONT,
        fontStyle: 'bold',
        fontSize: '20px',
        color: UI_COLOURS.ink,
        lineSpacing: 6,
        align: 'center',
        wordWrap: { width: 370 },
      })
      .setOrigin(0.5)
      .setName('baking-technique');
    this.body?.add([summary, report]);
    const detailPanel = this.createRoundedPanel(GAME_WIDTH / 2, 560, 782, 102, 0xfffbef, 0xd9b9e8);
    const sandbox = this.isSandboxSession();
    const progress =
      this.mode === 'repeatable' && !sandbox
        ? getMapleBakingProgress(getBrowserSaveService())
        : null;
    const balance =
      this.mode === 'repeatable' && !sandbox
        ? new ShimmerEconomyService(getBrowserSaveService()).getBalance()
        : null;
    const economyLine =
      this.mode === 'repeatable'
        ? balance === null
          ? 'Practice bake complete — no Shimmer was spent or earned, and your recipe notebook is unchanged.'
          : `Cinnamon buys it for ${formatShimmers(this.shimmerPayout)}. Ingredients cost ${formatShimmers(MAPLE_REPEAT_BAKE_COST)}, so this bake made +${this.shimmerPayout - MAPLE_REPEAT_BAKE_COST}. Balance: ${formatShimmers(balance)}`
        : 'Maple’s first Wobbly Cake is ready. Take it outside and show her.';
    const detail = this.add
      .text(
        GAME_WIDTH / 2,
        560,
        `${choiceLabel(TOPPINGS, this.topping)} · ${choiceLabel(FINISHES, this.finish)}\n${economyLine}${
          this.mode === 'repeatable'
            ? sandbox
              ? '\nPractice results are not written to your adventure save.'
              : `\nRecipe notebook: ${progress?.completedOutcomeCount ?? 0}/${progress?.totalOutcomeCount ?? 0} styles discovered.`
            : ''
        }`,
        {
          color: UI_COLOURS.softInk,
          fontFamily: UI_FONT,
          fontSize: '17px',
          fontStyle: 'bold',
          align: 'center',
          wordWrap: { width: 741 },
        },
      )
      .setOrigin(0.5);
    this.body?.add([badge, title, score, detailPanel, detail]);

    const again = () => {
      if (this.stage === 'result' && this.isSandboxSession() && !this.returning) {
        this.resetRun();
        this.renderStage();
      }
    };
    if (sandbox) this.createRoundedButton(805, 662, 260, 62, 'Bake again', again, this.body);
    if (this.mode === 'repeatable') {
      this.createRoundedButton(
        sandbox ? 475 : 640,
        662,
        260,
        62,
        this.resultExitLabel(),
        () => this.leaveActivity(false),
        this.body,
      );
    } else {
      this.createRoundedButton(
        GAME_WIDTH / 2,
        662,
        280,
        62,
        '✓ Show Maple',
        () => this.leaveActivity(false),
        this.body,
      );
    }

    if (!isReducedMotionEnabled())
      this.tweens.add({
        targets: cake,
        angle: 2.4,
        duration: 340,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

    this.portraitCompanion?.setHeader(
      `${outcome.icon} ${judgement.ratingLabel}`,
      `Wobble Score: ${judgement.score}/100`,
    );
    this.portraitCompanion?.setCards([
      {
        id: 'result',
        title:
          this.mode === 'quest'
            ? 'Take it to Maple'
            : sandbox
              ? 'Practice bake'
              : `Bakery pays ${this.shimmerPayout} ✨`,
        description: economyLine + ' ' + tip,
      },
    ]);
    this.portraitCompanion?.setActionGroups([
      {
        id: 'result',
        actions:
          this.mode === 'repeatable'
            ? [
                {
                  id: 'back',
                  label: this.resultExitLabel(),
                  onPress: () => this.leaveActivity(false),
                },
                ...(sandbox ? [{ id: 'again', label: 'Bake again', onPress: again }] : []),
              ]
            : [{ id: 'back', label: '✓ Show Maple', onPress: () => this.leaveActivity(false) }],
      },
    ]);
  }

  private drawCakeStand(x: number, y: number): void {
    const stand = this.add.graphics();
    stand.fillStyle(0xf5d5df, 1);
    stand.lineStyle(4, 0xce96aa, 0.8);
    stand.fillEllipse(x, y, 300, 56);
    stand.strokeEllipse(x, y, 300, 56);
    stand.fillRoundedRect(x - 18, y + 20, 36, 48, 12);
    stand.fillEllipse(x, y + 68, 130, 30);
    this.body?.add(stand);
  }

  private drawPlacedLayer(index: number, x: number, y: number): void {
    const layer = this.add.graphics();
    paintSponge(layer, x, y, [230, 205, 180][index], this.theme ?? 'sunshine', index);
    this.body?.add(layer);
  }
  private drawCakePreview(x: number, y: number, result = false) {
    const pen = paintCake(
      this.add.graphics(),
      this.theme ?? 'sunshine',
      this.layerOffsets,
      this.topping,
      this.finish,
    );
    const container = this.add.container(x, y, [pen]).setName('baking-cake');
    if (!result) container.setScale(0.86);
    this.body?.add(container);
    return container;
  }

  private createRoundedPanel(
    x: number,
    y: number,
    width: number,
    height: number,
    fillColour: number,
    strokeColour: number,
  ): Phaser.GameObjects.Graphics {
    const panel = this.add.graphics();
    panel.fillStyle(fillColour, 1);
    panel.lineStyle(3, strokeColour, 0.95);
    panel.fillRoundedRect(x - width / 2, y - height / 2, width, height, 22);
    panel.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 22);
    return panel;
  }

  private createChoiceCard(
    x: number,
    y: number,
    width: number,
    height: number,
    name: string,
    titleText: string,
    description: string,
    accent: number,
    onPress: () => void,
  ): void {
    const card = this.createRoundedPanel(x, y, width, height, 0xfffbef, accent);
    const icon = paintChoice(this.add.graphics().setPosition(x, y - (description ? 49 : 22)), name);
    const title = this.add
      .text(x, y + (description ? 25 : 23), titleText, {
        color: UI_COLOURS.ink,
        fontFamily: UI_FONT,
        fontSize: '21px',
        fontStyle: 'bold',
        align: 'center',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .setName(name);
    const detail = this.add
      .text(x, y + height * 0.31, description, {
        color: UI_COLOURS.softInk,
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: width - 34 },
      })
      .setOrigin(0.5);
    const hit = this.add
      .rectangle(x, y, width, height, 0xffffff, 0.001)
      .setAlpha(0.001)
      .setInteractive({ useHandCursor: true });
    if (name.startsWith('h3-r2-baking-topping:') || name.startsWith('h3-r2-baking-finish:')) {
      hit.setData('activity-owned-audio', true);
      title.setData('activity-owned-audio', true);
    }
    const hoverIn = () => card.setAlpha(0.86);
    const hoverOut = () => card.setAlpha(1);
    hit.on('pointerover', hoverIn);
    hit.on('pointerout', hoverOut);
    hit.on('pointerdown', onPress);
    title.on('pointerover', hoverIn);
    title.on('pointerout', hoverOut);
    title.on('pointerdown', onPress);
    this.body?.add([card, icon, title, detail, hit]);
  }

  private createRoundedButton(
    x: number,
    y: number,
    width: number,
    height: number,
    labelText: string,
    onPress: () => void,
    parent?: Phaser.GameObjects.Container | null,
    depth?: number,
  ): void {
    const shadow = this.add.graphics();
    shadow.fillStyle(0x4c3446, 0.18);
    shadow.fillRoundedRect(x - width / 2 + 4, y - height / 2 + 5, width, height, height / 2);
    const surface = this.add.graphics();
    drawUiPanel(surface, x, y, width, height, {
      fill: UI_COLOURS.gold,
      stroke: UI_COLOURS.goldStrong,
      radius: height / 2,
      lineWidth: UI_DESIGN_TOKENS.border.controlPx,
      alpha: 1,
    });
    const { label, hit } = createLabelledUiAction(this, x, y, width, height, labelText, onPress);
    if (labelText === 'Bake again') hit.setName('baking-again');
    hit.setAlpha(0.001);
    hit.on('pointerover', () => surface.setAlpha(0.82));
    hit.on('pointerout', () => surface.setAlpha(1));
    if (depth !== undefined) {
      shadow.setDepth(depth);
      surface.setDepth(depth + 0.01);
      label.setDepth(depth + 0.02);
      hit.setDepth(depth + 0.03);
    }
    parent?.add([shadow, surface, label, hit]);
  }

  private renderPortraitDecorate(): void {
    if (!this.portraitCompanion) {
      return;
    }
    const choosingTopping = this.topping === null;
    const choices = choosingTopping ? TOPPINGS : FINISHES;
    this.portraitCompanion.setHeader(
      choosingTopping ? '🍓 Choose a topping' : '✨ Finish the cake',
      choosingTopping ? 'Decoration is creative, not scored.' : 'One last flourish.',
    );
    const actions: PortraitModalAction[] = choices.map((choice) => ({
      id: `${choosingTopping ? 'topping' : 'finish'}-${choice.value}`,
      label: `${choice.icon} ${choice.label}`,
      onPress: () => {
        if (choosingTopping) {
          this.applyTopping(choice.value as BakeryTopping);
        } else {
          this.applyFinish(choice.value as BakeryFinish);
        }
      },
    }));
    this.portraitCompanion.setActionGroups([{ id: 'decorate', actions }, this.portraitExitGroup()]);
  }

  private portraitExitGroup(): { id: string; actions: PortraitModalAction[] } {
    return {
      id: 'exit',
      actions: [{ id: 'back', label: this.exitLabel(), onPress: () => this.leaveActivity(true) }],
    };
  }

  private handleEscape(): void {
    this.leaveActivity(true);
  }

  private handleSpaceDown(): void {
    if (this.stage === 'measure') {
      this.startMeasure();
      return;
    }
    if (this.stage === 'icing') {
      this.keyboardIcing();
    }
  }

  private handleSpaceUp(): void {
    if (this.stage === 'measure' && this.measureHolding) {
      this.finishMeasure();
    }
  }

  private handleEnter(): void {
    if (this.stage === 'recipe') {
      this.chooseRecipe(RECIPES[0]?.value ?? 'sunshine');
    } else if (this.stage === 'measure') {
      this.nudgeMeasure(0.09);
    } else if (this.stage === 'mix') {
      this.keyboardStir(1);
    } else if (this.stage === 'icing') {
      this.keyboardIcing();
    } else if (this.stage === 'decorate') {
      if (this.topping === null) {
        this.applyTopping(TOPPINGS[0]?.value ?? 'berries');
      } else {
        this.applyFinish(FINISHES[0]?.value ?? 'sprinkles');
      }
    }
  }

  private chooseByIndex(index: number): void {
    if (this.stage === 'recipe') {
      const choice = RECIPES[index];
      if (choice) {
        this.chooseRecipe(choice.value);
      }
      return;
    }
    if (this.stage === 'decorate') {
      if (this.topping === null) {
        const choice = TOPPINGS[index];
        if (choice) {
          this.applyTopping(choice.value);
        }
      } else {
        const choice = FINISHES[index];
        if (choice) {
          this.applyFinish(choice.value);
        }
      }
    }
  }

  private exitLabel(): string {
    return this.miniGameSession?.source === 'just-games' ? '← Back to Games' : '← Back to Bakery';
  }

  private isSandboxSession(): boolean {
    return this.miniGameSession?.sideEffectPolicy === 'sandbox';
  }

  private resultExitLabel(): string {
    return this.miniGameSession?.source === 'just-games' ? '✓ Back to Games' : '✓ Back to Bakery';
  }

  private refundIncompleteBake(): void {
    if (!this.chargedAdventure || this.completedRun) return;
    runMiniGameAdventureEffect(this.miniGameSession, 'shimmer', () => {
      const service = getBrowserSaveService();
      const current = service.load();
      // Another tab may have started a different Adventure since we paid.
      if (!current || current.createdAt !== this.chargedAdventure) return;
      service.save(applyShimmerEarnToSave(current, MAPLE_REPEAT_BAKE_COST));
      this.chargedAdventure = null;
    });
  }

  private leaveActivity(refundIncomplete: boolean): void {
    if (this.returning) return;
    if (refundIncomplete) this.refundIncompleteBake();
    this.returning = true;
    if (this.miniGameSession) {
      returnFromMiniGame(this, this.miniGameSession);
      return;
    }

    this.scene.stop();
    if (this.game.scene.isPaused(this.returnScene)) {
      this.game.scene.resume(this.returnScene);
    } else if (!this.game.scene.isActive(this.returnScene)) {
      this.game.scene.start(this.returnScene);
    }
  }
}
