import { AUDIO_CATALOGUE, type AudioCatalogueEntry } from '../generated/audioCatalogue';
import type { DialogueNode } from './contentTypes';

export interface VoiceBinding {
  speakerId: string;
  text: string;
  path: string;
}

// These are frozen recording scripts, not live references to content text.
// Editing a subtitle must invalidate its old clip until it has been re-recorded.
const WILLOW_OPENING: VoiceBinding = {
  speakerId: 'character:willow',
  text: "Oh! Hello. I'm Willow. I'm trying to make this little patch feel more magical.",
  path: '/audio/voice/willow/willow-moonflowers-intro-1.mp3',
};

/** A clip must match the stable dialogue/node identity, exact current text,
 * speaker and exact local catalogue asset. Planned optional clips are silent
 * until present; generic runtime short-line aliases deliberately have no voice
 * entry. Assets are static, local, and demand-loaded by the shared audio owner.
 */
export const VOICE_BINDINGS: Readonly<Record<string, VoiceBinding>> = {
  'dialogue:pip-welcome|dialogue-node:pip-welcome-hello': {
    speakerId: 'character:pip',
    text: "Oh! Hello! I'm Pip. I'm a glimmerling. Sorry about the smoke. I was practising a dramatic entrance!",
    path: '/audio/voice/pip/welcome-hello.mp3',
  },
  'dialogue:willow-moonflowers-intro|dialogue-node:willow-moonflowers-intro-1': WILLOW_OPENING,
  'dialogue:willow-moonflowers-intro|dialogue-node:willow-moonflowers-intro-2': {
    speakerId: 'character:willow',
    text: 'I’d love to grow Moonflowers here. Could you bring me three Moonflower seeds?',
    path: '/audio/voice/willow/willow-moonflowers-intro-2.mp3',
  },
  'dialogue:willow-moonflowers-intro|dialogue-node:willow-moonflowers-intro-3': {
    speakerId: 'character:willow',
    text: 'Look beside the stems in Moonflower Field. The seeds glow like tiny moons!',
    path: '/audio/voice/willow/willow-moonflowers-intro-3.mp3',
  },
  // The already-prepared quest opening is the same exact recorded line.
  'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-1':
    WILLOW_OPENING,
  'dialogue:nova-first-race-intro|dialogue-node:nova-first-race-intro-1': {
    speakerId: 'character:nova',
    text: "Hey! You made it. I'm Nova. Rainbow Run looks fast, but your first go is just about finding the rhythm.",
    path: '/audio/voice/nova/nova-first-race-intro-1.mp3',
  },
  'dialogue:nova-first-race-intro|dialogue-node:nova-first-race-intro-2': {
    speakerId: 'character:nova',
    text: 'Hold RIGHT or D, or hold the RUN button, to gallop. Tap JUMP or press Space when an obstacle comes up, and the bright strips give you a boost.',
    path: '/audio/voice/nova/nova-first-race-intro-2.mp3',
  },
  'dialogue:nova-first-race-intro|dialogue-node:nova-first-race-intro-3': {
    speakerId: 'character:nova',
    text: "Cross the finish and come find me. Your first ribbon is for finishing, so your place doesn't decide whether you get one.",
    path: '/audio/voice/nova/nova-first-race-intro-3.mp3',
  },
  'dialogue:ripple-brook-song-intro|dialogue-node:ripple-brook-song-intro-1': {
    speakerId: 'character:ripple',
    text: 'Hello! I am Ripple. Crystal Brook usually hums when the water reaches this bend, but today one little part of the tune is missing.',
    path: '/audio/voice/ripple/ripple-brook-song-intro-1.mp3',
  },
  'dialogue:ripple-brook-song-intro|dialogue-node:ripple-brook-song-intro-2': {
    speakerId: 'character:ripple',
    text: 'Two Singing Shells should help me hear where the tune has gone. There are always a couple resting beside the reeds and lower pool.',
    path: '/audio/voice/ripple/ripple-brook-song-intro-2.mp3',
  },
  // Exact registered quest follow-ups; identical Willow planting line shares its asset.
  'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-2': {
    speakerId: 'character:willow',
    text: 'I was hoping to plant three Moonflower seeds here.',
    path: '/audio/voice/willow/willow-moonflowers-prepared-2.mp3',
  },
  'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-3': {
    speakerId: 'character:willow',
    text: 'Wait... you already have three! You found exactly what I need.',
    path: '/audio/voice/willow/willow-moonflowers-prepared-3.mp3',
  },
  'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-4': {
    speakerId: 'character:willow',
    text: 'One seed for each colour! Let’s plant them and see what blooms.',
    path: '/audio/voice/willow/willow-moonflowers-prepared-4.mp3',
  },
  'dialogue:willow-moonflowers-prepared|dialogue-node:willow-moonflowers-prepared-5': {
    speakerId: 'character:willow',
    text: 'There. All planted! And I made you a Moonflower Lantern to say thank you.',
    path: '/audio/voice/willow/willow-moonflowers-prepared-5.mp3',
  },
  'dialogue:willow-moonflowers-reminder|dialogue-node:willow-moonflowers-reminder-1': {
    speakerId: 'character:willow',
    text: 'Look for three glowing crescent seeds beside the stems in Moonflower Field. The flowers can stay where they are.',
    path: '/audio/voice/willow/willow-moonflowers-reminder-1.mp3',
  },
  'dialogue:willow-moonflowers-return|dialogue-node:willow-moonflowers-return-1': {
    speakerId: 'character:willow',
    text: 'You found them! They are even brighter than I hoped.',
    path: '/audio/voice/willow/willow-moonflowers-return-1.mp3',
  },
  'dialogue:willow-moonflowers-return|dialogue-node:willow-moonflowers-return-2': {
    speakerId: 'character:willow',
    text: 'One seed for each colour! Let’s plant them and see what blooms.',
    path: '/audio/voice/willow/willow-moonflowers-prepared-4.mp3',
  },
  'dialogue:willow-moonflowers-return|dialogue-node:willow-moonflowers-return-3': {
    speakerId: 'character:willow',
    text: 'There. All planted! I made you a Moonflower Lantern to say thank you.',
    path: '/audio/voice/willow/willow-moonflowers-return-3.mp3',
  },
  'dialogue:willow-moonflowers-followup|dialogue-node:willow-moonflowers-followup-1': {
    speakerId: 'character:willow',
    text: 'Look at them glow! The village feels a little more like home now.',
    path: '/audio/voice/willow/willow-moonflowers-followup-1.mp3',
  },
  'dialogue:willow-moonflowers-friend-followup|dialogue-node:willow-moonflowers-friend-followup-1':
    {
      speakerId: 'character:willow',
      text: 'My friend! Every time the moonflowers glow, I remember that we planted them together.',
      path: '/audio/voice/willow/willow-moonflowers-friend-followup-1.mp3',
    },
  'dialogue:nova-first-race-reminder|dialogue-node:nova-first-race-reminder-1': {
    speakerId: 'character:nova',
    text: "The first-run flags are ready. Hold RUN, RIGHT or D to gallop, jump what you want to jump, and keep going to the finish. I'll see you there.",
    path: '/audio/voice/nova/nova-first-race-reminder-1.mp3',
  },
  'dialogue:nova-first-race-result-win|dialogue-node:nova-first-race-result-win-1': {
    speakerId: 'character:nova',
    text: "First place on your first run. That was quick. I thought I'd have longer to show you the course!",
    path: '/audio/voice/nova/nova-first-race-result-win-1.mp3',
  },
  'dialogue:nova-first-race-result-win|dialogue-node:nova-first-race-result-win-2': {
    speakerId: 'character:nova',
    text: 'That Finisher Ribbon is yours, and the Sunrise Sprint is open now. Winning this one got you bragging rights, not a locked-away story.',
    path: '/audio/voice/nova/nova-first-race-result-win-2.mp3',
  },
  'dialogue:nova-first-race-result-finish|dialogue-node:nova-first-race-result-finish-1': {
    speakerId: 'character:nova',
    text: "That's your first Rainbow Run in the book. Now you know where the run, jump, boost and finish all fit together.",
    path: '/audio/voice/nova/nova-first-race-result-finish-1.mp3',
  },
  'dialogue:nova-first-race-result-finish|dialogue-node:nova-first-race-result-finish-2': {
    speakerId: 'character:nova',
    text: 'That Finisher Ribbon is yours, and the Sunrise Sprint is open now. Race it whenever you feel like another go.',
    path: '/audio/voice/nova/nova-first-race-result-finish-2.mp3',
  },
  'dialogue:nova-first-race-followup|dialogue-node:nova-first-race-followup-1': {
    speakerId: 'character:nova',
    text: "Sunrise Sprint is open whenever you want it. No pressure from me. I'll race when you race.",
    path: '/audio/voice/nova/nova-first-race-followup-1.mp3',
  },
  'dialogue:ripple-brook-song-reminder|dialogue-node:ripple-brook-song-reminder-1': {
    speakerId: 'character:ripple',
    text: 'Listen near the reed bank and the lower pool. The shells are not hiding very hard, they like being found.',
    path: '/audio/voice/ripple/ripple-brook-song-reminder-1.mp3',
  },
  'dialogue:ripple-brook-song-return|dialogue-node:ripple-brook-song-return-1': {
    speakerId: 'character:ripple',
    text: 'You found both! Hear how they answer each other? That was the missing bit. The brook sounds like itself again.',
    path: '/audio/voice/ripple/ripple-brook-song-return-1.mp3',
  },
  'dialogue:ripple-brook-song-return|dialogue-node:ripple-brook-song-return-2': {
    speakerId: 'character:ripple',
    text: 'I made you a prism mobile from safe little crystal chips. Hang it at home and you can keep a piece of the brook light with you.',
    path: '/audio/voice/ripple/ripple-brook-song-return-2.mp3',
  },
  'dialogue:ripple-brook-song-followup|dialogue-node:ripple-brook-song-followup-1': {
    speakerId: 'character:ripple',
    text: 'The water song is still here. Sometimes I stand quietly and try to spot which little sound it will use next.',
    path: '/audio/voice/ripple/ripple-brook-song-followup-1.mp3',
  },
  // Provisional Marigold and Lumi audition scripts; exact registered prompt or line.
  'dialogue:marigold-picnic-waiting-for-cake|dialogue-node:marigold-picnic-waiting-for-cake-1': {
    speakerId: 'character:marigold',
    text: 'I am planning a picnic, but Maple is still in the middle of her very important Wobbly Cake business. Help her finish that first, then come back and we can make Picnic Hill properly spectacular.',
    path: '/audio/voice/marigold/marigold-picnic-waiting-for-cake-1.mp3',
  },
  'dialogue:marigold-picnic-intro|dialogue-node:marigold-picnic-intro-1': {
    speakerId: 'character:marigold',
    text: 'Perfect timing! I have buns, berry fizz, napkins and exactly no idea what our meadow picnic should look like.',
    path: '/audio/voice/marigold/marigold-picnic-intro-1.mp3',
  },
  'dialogue:marigold-picnic-intro|dialogue-node:marigold-picnic-theme-choice': {
    speakerId: 'character:marigold',
    text: 'Which picnic theme should we make?',
    path: '/audio/voice/marigold/marigold-picnic-theme-choice.mp3',
  },
  'dialogue:marigold-picnic-intro|dialogue-node:marigold-picnic-sunshine-picked': {
    speakerId: 'character:marigold',
    text: 'Sunshine it is! Yellow blankets, sunflower jars and enough warm colour to make the clouds jealous. Meet us on Picnic Hill!',
    path: '/audio/voice/marigold/marigold-picnic-sunshine-picked.mp3',
  },
  'dialogue:marigold-picnic-intro|dialogue-node:marigold-picnic-moonflower-picked': {
    speakerId: 'character:marigold',
    text: 'Moonflowers! Blue blankets, little silver stars and glowing flowers. Picnic Hill is going to look dreamy.',
    path: '/audio/voice/marigold/marigold-picnic-moonflower-picked.mp3',
  },
  'dialogue:marigold-picnic-intro|dialogue-node:marigold-picnic-rainbow-picked': {
    speakerId: 'character:marigold',
    text: 'Rainbow bright! Every colour gets invited. I will bring the striped blanket, you bring yourself, and we will meet on Picnic Hill!',
    path: '/audio/voice/marigold/marigold-picnic-rainbow-picked.mp3',
  },
  'dialogue:marigold-picnic-sunshine-followup|dialogue-node:marigold-picnic-sunshine-followup-1': {
    speakerId: 'character:marigold',
    text: 'Your sunshine picnic is still waiting on the hill. I may have baked one or twelve extra buns for it.',
    path: '/audio/voice/marigold/marigold-picnic-sunshine-followup-1.mp3',
  },
  'dialogue:marigold-picnic-moonflower-followup|dialogue-node:marigold-picnic-moonflower-followup-1':
    {
      speakerId: 'character:marigold',
      text: 'The Moonflower picnic looks especially magical when the breeze moves the little silver stars. Excellent choosing.',
      path: '/audio/voice/marigold/marigold-picnic-moonflower-followup-1.mp3',
    },
  'dialogue:marigold-picnic-rainbow-followup|dialogue-node:marigold-picnic-rainbow-followup-1': {
    speakerId: 'character:marigold',
    text: 'The rainbow picnic can be spotted from halfway across the meadow. Subtle? No. Splendid? Absolutely.',
    path: '/audio/voice/marigold/marigold-picnic-rainbow-followup-1.mp3',
  },
  'dialogue:marigold-picnic-followup|dialogue-node:marigold-picnic-followup-1': {
    speakerId: 'character:marigold',
    text: 'The picnic is ready on the meadow hill. Come and see what everyone has brought!',
    path: '/audio/voice/marigold/marigold-picnic-followup-1.mp3',
  },
  'dialogue:lumi-starwell-intro|dialogue-node:lumi-starwell-intro-1': {
    speakerId: 'character:lumi',
    text: 'You followed the spiral and the humming tree all the way here. Most visitors notice one clue and hurry past the other.',
    path: '/audio/voice/lumi/lumi-starwell-intro-1.mp3',
  },
  'dialogue:lumi-starwell-intro|dialogue-node:lumi-starwell-intro-2': {
    speakerId: 'character:lumi',
    text: 'I am Lumi. I look after the little lights when they gather around the Starwell, but they chose to show you the path themselves.',
    path: '/audio/voice/lumi/lumi-starwell-intro-2.mp3',
  },
  'dialogue:lumi-starwell-intro|dialogue-node:lumi-starwell-intro-3': {
    speakerId: 'character:lumi',
    text: 'The Woods is not trying to trick you. It just likes being noticed slowly. Come back sometimes and the lights may arrange themselves differently.',
    path: '/audio/voice/lumi/lumi-starwell-intro-3.mp3',
  },
  'dialogue:lumi-starwell-followup|dialogue-node:lumi-starwell-followup-1': {
    speakerId: 'character:lumi',
    text: 'The Starwell remembers you now. The fireflies are much less secretive once they decide someone pays attention.',
    path: '/audio/voice/lumi/lumi-starwell-followup-1.mp3',
  },
  'dialogue:pebble-odd-things-intro|dialogue-node:pebble-odd-things-intro-1': {
    speakerId: 'character:pebble',
    text: 'Oh! You have excellent finding-hooves. The Sunbeam Fountain has stopped making its happy little shimmer, and I know exactly the sort of odd things that could fix it.',
    path: '/audio/voice/pebble/pebble-odd-things-intro-1.mp3',
  },
  'dialogue:pebble-odd-things-intro|dialogue-node:pebble-odd-things-intro-2': {
    speakerId: 'character:pebble',
    text: 'I need three peculiar pieces. One is somewhere in Moonflower Glade, one is beyond the Story House, and one is down in Rainbow Meadow. None are rare, just well hidden.',
    path: '/audio/voice/pebble/pebble-odd-things-intro-2.mp3',
  },
  'dialogue:pebble-odd-things-intro|dialogue-node:pebble-odd-things-intro-3': {
    speakerId: 'character:pebble',
    text: 'Look for little glints while you explore. If a thing looks too strange to be useful, it is probably perfect.',
    path: '/audio/voice/pebble/pebble-odd-things-intro-3.mp3',
  },
};

export function resolveVoiceBinding(
  dialogueId: string,
  node: DialogueNode,
  bindings: Readonly<Record<string, VoiceBinding>> = VOICE_BINDINGS,
  catalogue: readonly AudioCatalogueEntry[] = AUDIO_CATALOGUE,
): string | null {
  if (
    dialogueId === 'dialogue:world-conversation-short' ||
    dialogueId === 'dialogue:world-conversation-choice'
  )
    return null;
  const binding = bindings[`${dialogueId}|${node.id}`];
  const text = node.type === 'line' ? node.text : node.prompt;
  if (
    binding?.speakerId !== node.speakerId ||
    binding.text !== text ||
    !/^\/audio\/voice\/[a-z0-9/-]+\.mp3$/.test(binding.path)
  )
    return null;
  const id = `voice:${binding.path.slice('/audio/voice/'.length, -4)}`;
  return catalogue.some((asset) => asset.id === id && asset.path === binding.path)
    ? binding.path
    : null;
}
