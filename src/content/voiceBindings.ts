import { VOICE_CATALOGUE } from '../generated/voiceCatalogue';
import type { AudioCatalogueEntry } from '../generated/worldAudioCatalogue';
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

// Fixed authored short lines have their own exact speaker + text key.
// This is not a dynamic TTS fallback and does not voice arbitrary generated words.
export const SHORT_VOICE_BINDINGS: readonly VoiceBinding[] = [
  {
    speakerId: 'resident:breeze',
    text: 'Your little sky pennant looks exactly right when the wind catches it.',
    path: '/audio/voice/breeze/breeze-short-0f0acbb5babc.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'Racing is fun, but sometimes the best route is the one where nobody is timing you.',
    path: '/audio/voice/breeze/breeze-short-46b86c57ad69.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'A good race can still be a good race when you stop to look around.',
    path: '/audio/voice/breeze/breeze-short-5d66bb42da60.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'I always notice the wind before I notice the finish line.',
    path: '/audio/voice/breeze/breeze-short-5e6ed85e4020.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'High places are best for spotting secret paths.',
    path: '/audio/voice/breeze/breeze-short-6e984fd94c8b.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'Can you ring the gold bell beside the mill? It opens the lookout!',
    path: '/audio/voice/breeze/breeze-short-712a26907313.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'Once the lookout opens, look back towards the flowers rather than the north path.',
    path: '/audio/voice/breeze/breeze-short-8c059afe2caa.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'The windmill bell likes three clear notes. Listen between the gusts.',
    path: '/audio/voice/breeze/breeze-short-932c6d94d58d.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'You found the glint from the lookout! I knew the Meadow was hiding a curve in that flower path.',
    path: '/audio/voice/breeze/breeze-short-c9f4d196432b.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'The door is open! Try the telescope. I saw a flash near the flowers.',
    path: '/audio/voice/breeze/breeze-short-d1b36871631b.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'Our three-shell story is still sitting at Shell Cove. The tide has not managed to edit it yet.',
    path: '/audio/voice/coral/coral-short-1864a3887195.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'The best shells are not always the shiniest ones.',
    path: '/audio/voice/coral/coral-short-38dc43cc8c0d.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'One shell hides near the Cove, one likes the tide pools and one is tucked towards Moonlit Point.',
    path: '/audio/voice/coral/coral-short-3943374b82a6.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'Twinkle & Thread copied one of the shell patterns onto a ribbon. I think it looks extremely beachy.',
    path: '/audio/voice/coral/coral-short-44900bc8cde3.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'We need the Sunrise Spiral, Moon-speckle and Wave-fan shells. None of them need to be taken apart or traded.',
    path: '/audio/voice/coral/coral-short-5cf71762df5d.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'The beachcombing basket is ready whenever you fancy another slow look along the shore.',
    path: '/audio/voice/coral/coral-short-67cdbd7e0bd2.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'When you have all three, bring them to the little shell circle in the Cove.',
    path: '/audio/voice/coral/coral-short-6e01a02d7c38.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'The tide leaves clues everywhere if you know where to look.',
    path: '/audio/voice/coral/coral-short-d05e7c7b5ca8.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'I sort beach treasures by the sound they make in my pocket.',
    path: '/audio/voice/coral/coral-short-f14158b0d603.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'The permanent light trail makes the Grove easy to find without making the Woods feel less mysterious.',
    path: '/audio/voice/fern/fern-short-1e7ac3299f7b.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fireflies are terrible at standing in tidy lines.',
    path: '/audio/voice/fern/fern-short-3d722822dbd3.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'The lantern plant still opens when the fireflies gather. I think it likes having company.',
    path: '/audio/voice/fern/fern-short-586bdf7f23a4.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Your little Firefly Lantern is the take-home version. The Grove is the enormous version.',
    path: '/audio/voice/fern/fern-short-82f312420491.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'The Woods are never really quiet. You just have to listen smaller.',
    path: '/audio/voice/fern/fern-short-8af8a576b1a1.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'The fireflies are not rushing us. That is usually a clue in itself.',
    path: '/audio/voice/fern/fern-short-8e19943fb85c.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Mooncaps glow brightest when the path gets dark.',
    path: '/audio/voice/fern/fern-short-a71ddb0da8be.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Patient lights first, friendly old tree second, then the lantern plant inside the Grove.',
    path: '/audio/voice/fern/fern-short-aed74b9582b3.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'The little trail is still shining. The Woods decided this secret can stay findable.',
    path: '/audio/voice/fern/fern-short-cc976ee531cf.mp3',
  },
  {
    speakerId: 'resident:quill',
    text: 'A good library should have quiet corners, bright lamps and at least one cushion that is impossible to sit on neatly.',
    path: '/audio/voice/quill/quill-short-422c7df4db2d.mp3',
  },
  {
    speakerId: 'resident:quill',
    text: 'I keep the newest adventure cards near the round table so nobody has to reach too high.',
    path: '/audio/voice/quill/quill-short-476e71c4c3f5.mp3',
  },
  {
    speakerId: 'resident:quill',
    text: 'Every shelf has a story, but the best ones are the stories you bring back with you.',
    path: '/audio/voice/quill/quill-short-d38f2d9d864c.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'I’m leaving the flags up so you can race again whenever you like.',
    path: '/audio/voice/skipper/skipper-short-2301e9526a67.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Shoreline Surge is ready! Enter the Starlight Beach Cup clubhouse beside Star Dunes.',
    path: '/audio/voice/skipper/skipper-short-77f20355d30f.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Start with the striped marker high in Star Dunes. It whistles when the breeze is right.',
    path: '/audio/voice/skipper/skipper-short-7d864541bb6c.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Find both wind clues, then bring them back to my route sketch in Star Dunes.',
    path: '/audio/voice/skipper/skipper-short-8cb19df61e22.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'A kite is just a flag that decided to go exploring.',
    path: '/audio/voice/skipper/skipper-short-9300b672f559.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'If the dune marker points seaward, keep following the wind all the way to Moonlit Point.',
    path: '/audio/voice/skipper/skipper-short-98110afa455d.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'The dune marker and Moonlit Point make a very wiggly pair. Exactly what I hoped for.',
    path: '/audio/voice/skipper/skipper-short-9ce3b1eca2d7.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'If the wind changes, the whole game changes. That is the fun bit.',
    path: '/audio/voice/skipper/skipper-short-a938535f503b.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Want to help test a sand track? Look for my route sketch in Star Dunes.',
    path: '/audio/voice/skipper/skipper-short-b79413ed5703.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The egg is cracking! Go straight to the Cottage and check the nest.',
    path: '/audio/voice/echo/echo-short-02dfd4b6cc6f.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'One more! Tap number 3, the little lavender crystal on the right.',
    path: '/audio/voice/echo/echo-short-0a25942d6305.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Water changes a chime more than you would expect.',
    path: '/audio/voice/echo/echo-short-125f531ddbe8.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The cave crystals are all different sizes, so their notes are different too.',
    path: '/audio/voice/echo/echo-short-2021a179f74e.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Deep hum first. Bright ping second. Tiny bell last. I am trying not to hum the answer too loudly.',
    path: '/audio/voice/echo/echo-short-20d6efa85d94.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Ripple says the Brook had room for one more song all along. I think they are right.',
    path: '/audio/voice/echo/echo-short-2a8ed4e0465d.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Inspect the carved spirals on the Hollow Tree by the Sunbeam Village sign.',
    path: '/audio/voice/echo/echo-short-2c249c9bf0d5.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Good! Follow the path around the pool to number 2, the tall aqua crystal at the back.',
    path: '/audio/voice/echo/echo-short-316f7f265737.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Return to the Hollow Tree, enter the Nook and reach for the glow.',
    path: '/audio/voice/echo/echo-short-3f5ea61254b6.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Go to Moonflower Bridge and choose Listen.',
    path: '/audio/voice/echo/echo-short-43bd2ff0f645.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Go through the open Crystal Grotto arch. The egg needs the song from the crystals inside.',
    path: '/audio/voice/echo/echo-short-4deb3e8d043a.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The Hollow Tree’s light woke the egg. Find Echo in Crystal Brook, east of Rainbow Meadow.',
    path: '/audio/voice/echo/echo-short-54e0b5eaeb2a.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Let’s play the crystals around this pool. Start with number 1, the broad blue crystal on the left.',
    path: '/audio/voice/echo/echo-short-8a6f6de7c029.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Every crystal has a note. I am trying to find the silliest one.',
    path: '/audio/voice/echo/echo-short-95b943e61177.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Go to the musical arch in Crystal Brook. Make your first Crystalarium offering to open the Grotto.',
    path: '/audio/voice/echo/echo-short-a3d93d858616.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The Grotto is glowing even before I get there now. That feels like a very good sign.',
    path: '/audio/voice/echo/echo-short-ae6c7d9d6a58.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Echo listens to the glowing grotto. “There it is again. The Brook kept our three notes and tucked them into its own song.”',
    path: '/audio/voice/echo/echo-short-cc7fe23eaab0.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'See the arch with the golden notes? Play Crystalarium there. Grow and merge matching crystals, then make your first offering to open the Grotto. I’ll meet you inside.',
    path: '/audio/voice/echo/echo-short-d0f79bc8d4be.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Your Crystal Chime is the small version. The grotto is the very, very large version.',
    path: '/audio/voice/echo/echo-short-d1dfe65d32d8.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The shell is wobbling! Hurry back to the Cottage to meet what’s inside.',
    path: '/audio/voice/echo/echo-short-dcfdace1662a.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'The grotto kept our three notes. It sounds fuller every time the water moves now.',
    path: '/audio/voice/echo/echo-short-ea2d0132742e.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Sometimes the Brook answers back. Ripple says that is normal.',
    path: '/audio/voice/echo/echo-short-ff4df06be264.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'Marigold lets me test the decorations that are too silly for the counter.',
    path: '/audio/voice/maple/maple-short-1c7339cc4849.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'Marigold lets me test the decorations that are too silly for the counter.',
    path: '/audio/voice/maple/maple-short-1c7339cc4849.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'I keep finding crumbs in my mane. Very mysterious.',
    path: '/audio/voice/maple/maple-short-2c02fccf6238.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'I keep finding crumbs in my mane. Very mysterious.',
    path: '/audio/voice/maple/maple-short-2c02fccf6238.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'The picnic-basket pattern is in the Bakery now. I gave it extra pockets for emergency buns.',
    path: '/audio/voice/maple/maple-short-2e7209a7176e.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'The picnic-basket pattern is in the Bakery now. I gave it extra pockets for emergency buns.',
    path: '/audio/voice/maple/maple-short-2e7209a7176e.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'If the race crowd gets hungry later, I have plans. Extremely crumbly plans.',
    path: '/audio/voice/maple/maple-short-43b1687a7523.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'If the race crowd gets hungry later, I have plans. Extremely crumbly plans.',
    path: '/audio/voice/maple/maple-short-43b1687a7523.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'A bun tastes better outside. I am almost sure that is science.',
    path: '/audio/voice/maple/maple-short-5d9c58d2b0f3.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'A bun tastes better outside. I am almost sure that is science.',
    path: '/audio/voice/maple/maple-short-5d9c58d2b0f3.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'Picnic Hill has the perfect slope: enough view, not enough slope for buns to escape.',
    path: '/audio/voice/maple/maple-short-7383aa280b4c.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'Picnic Hill has the perfect slope: enough view, not enough slope for buns to escape.',
    path: '/audio/voice/maple/maple-short-7383aa280b4c.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'I am testing whether snacks taste more colourful in Rainbow Meadow.',
    path: '/audio/voice/maple/maple-short-ae330102ea2f.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'I am testing whether snacks taste more colourful in Rainbow Meadow.',
    path: '/audio/voice/maple/maple-short-ae330102ea2f.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'Our Wobbly Cake leaned slightly to the left and tasted completely correct.',
    path: '/audio/voice/maple/maple-short-b1d244bd2280.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'Our Wobbly Cake leaned slightly to the left and tasted completely correct.',
    path: '/audio/voice/maple/maple-short-b1d244bd2280.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'I need a celebration cake with personality. Pick a colour plan in the Bakery, then bring the magnificently wobbly result back to me!',
    path: '/audio/voice/maple/maple-short-db2a11c8946e.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'I need a celebration cake with personality. Pick a colour plan in the Bakery, then bring the magnificently wobbly result back to me!',
    path: '/audio/voice/maple/maple-short-db2a11c8946e.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'I still think “more sprinkles” is a valid answer to almost every baking question.',
    path: '/audio/voice/maple/maple-short-f70397ca2f2f.mp3',
  },
  {
    speakerId: 'character:maple',
    text: 'I still think “more sprinkles” is a valid answer to almost every baking question.',
    path: '/audio/voice/maple/maple-short-f70397ca2f2f.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'Maps are stories where you get to choose what happens next.',
    path: '/audio/voice/tansy/tansy-short-1cae60b909a7.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'Maps are stories where you get to choose what happens next.',
    path: '/audio/voice/tansy/tansy-short-1cae60b909a7.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'I keep my favourite clues on little cards so I do not forget them.',
    path: '/audio/voice/tansy/tansy-short-2c7f12a5924c.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'I keep my favourite clues on little cards so I do not forget them.',
    path: '/audio/voice/tansy/tansy-short-2c7f12a5924c.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'The repaired map is pinned down with four bookmarks now. I am taking no chances.',
    path: '/audio/voice/tansy/tansy-short-5bd3cb9c472b.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'The repaired map is pinned down with four bookmarks now. I am taking no chances.',
    path: '/audio/voice/tansy/tansy-short-5bd3cb9c472b.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'You found all three map corners in places I had walked past all week. Excellent noticing.',
    path: '/audio/voice/tansy/tansy-short-7e0889580072.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'You found all three map corners in places I had walked past all week. Excellent noticing.',
    path: '/audio/voice/tansy/tansy-short-7e0889580072.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'Some places look completely different when the sky changes.',
    path: '/audio/voice/tansy/tansy-short-8460265aa735.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'Some places look completely different when the sky changes.',
    path: '/audio/voice/tansy/tansy-short-8460265aa735.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'Three missing corners. Notice board, Bakery, somewhere sunny. I am repeating that so I do not lose the clues too.',
    path: '/audio/voice/tansy/tansy-short-949a419f1f5d.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'Three missing corners. Notice board, Bakery, somewhere sunny. I am repeating that so I do not lose the clues too.',
    path: '/audio/voice/tansy/tansy-short-949a419f1f5d.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'The Story House clue table will always tell you which map corner we are looking for next.',
    path: '/audio/voice/tansy/tansy-short-9a66bdce8b6d.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'The Story House clue table will always tell you which map corner we are looking for next.',
    path: '/audio/voice/tansy/tansy-short-9a66bdce8b6d.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'I added tiny stars beside the places we have actually visited. The map is getting busy!',
    path: '/audio/voice/tansy/tansy-short-9bfe84fd7efb.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'I added tiny stars beside the places we have actually visited. The map is getting busy!',
    path: '/audio/voice/tansy/tansy-short-9bfe84fd7efb.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'Three corners escaped from my favourite map. One likes notices, one smells like baking, and one flew somewhere sunny.',
    path: '/audio/voice/tansy/tansy-short-bb50b8b4c0b9.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: 'Three corners escaped from my favourite map. One likes notices, one smells like baking, and one flew somewhere sunny.',
    path: '/audio/voice/tansy/tansy-short-bb50b8b4c0b9.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Go to Moonflower Bridge and choose Listen.',
    path: '/audio/voice/pip/pip-world-handoff-01.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Return to the Hollow Tree, enter the Nook and reach for the glow.',
    path: '/audio/voice/pip/pip-world-handoff-02.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Inspect the carved spirals on the Hollow Tree by the Sunbeam Village sign.',
    path: '/audio/voice/pip/pip-world-handoff-03.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'The shell is wobbling! Hurry back to the Cottage to meet what’s inside.',
    path: '/audio/voice/pip/pip-world-handoff-04.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'The egg is cracking! Go straight to the Cottage and check the nest.',
    path: '/audio/voice/pip/pip-world-handoff-05.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Go through the open Crystal Grotto arch. The egg needs the song from the crystals inside.',
    path: '/audio/voice/pip/pip-world-handoff-06.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Go to the musical arch in Crystal Brook. Make your first Crystalarium offering to open the Grotto.',
    path: '/audio/voice/pip/pip-world-handoff-07.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'The Hollow Tree’s light woke the egg. Find Echo in Crystal Brook, east of Rainbow Meadow.',
    path: '/audio/voice/pip/pip-world-handoff-08.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'It still glows! The Valley Lights have a home here now. There is always room for another adventure.',
    path: '/audio/voice/pip/pip-world-handoff-09.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'The tree, the crystals, the fireflies and the sea can hear one another again. Luma heard their song first. You brought it home. Shall we light the lantern?',
    path: '/audio/voice/pip/pip-world-handoff-10.mp3',
  },
];

/** A clip must match the stable dialogue/node identity, exact current text,
 * speaker and exact local catalogue asset. Planned optional clips are silent
 * until present; generic runtime short-line aliases deliberately have no voice
 * entry unless explicitly frozen in SHORT_VOICE_BINDINGS. Assets are static, local, and demand-loaded by the shared audio owner.
 */
// Exact authored choice prompts and their optional response lines. Player button
// labels are not spoken, and a runtime node must have the appropriate kind.
export const CHOICE_VOICE_BINDINGS: readonly (VoiceBinding & {
  kind: 'choice' | 'choice-follow-up';
})[] = [
  {
    speakerId: 'resident:quill',
    text: 'Quill closes a little blue book around a silver bookmark. “Looking for a story or just a quiet corner?”',
    path: '/audio/voice/quill/quill-choice-f0e3c9d60788.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:quill',
    text: 'The newest Valley story cards live with the rest of the library now. I like watching the shelves fill up with adventures that really happened.',
    path: '/audio/voice/quill/quill-choice-follow-up-9d398a242be5.mp3',
    kind: 'choice-follow-up',
  },
];

export const LEGACY_NPC_VOICE_BINDINGS: readonly VoiceBinding[] = [
  {
    speakerId: 'resident:coral',
    text: '🐚 Coral: “The three-shell story is still at the Cove, and Twinkle & Thread has copied its pattern onto a new ribbon.”',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-933e0ffa8817.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: '🐚 Coral: “You found all three! Try arranging them in the glowing circle just above Shell Cove.”',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-c06b29cc6565.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: '🐚 Coral: “Three unusual shells keep turning up around the beach. Find the Sunrise Spiral, Moon-speckle and Wave-fan, then bring all three to my shell circle.”',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-d66d36ba8e46.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: '🐚 Coral: “One shell is near the Cove, one likes the tide pools and one hides towards Moonlit Point. Bring all three to the shell circle.”',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-e3374916d4ed.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: '🐚 Coral: “That arrangement is perfect. Keep the shells, they are yours. I have left the story circle here, and my beachcombing basket is ready whenever you want it.”',
    path: '/audio/voice/coral/coral-legacy-npc-feedback-e9da0db8a71c.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fern: “One last clue. Inside Firefly Grove there is a lantern plant the lights keep circling. I think that is what they wanted us to find.”',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-19ee8449c22f.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fern: “Start at Lantern Clearing. The fireflies that hover in a tidy line are the ones we want.”',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-2a6b4bed48be.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fern: “The lights stopped beside the oldest friendly-looking tree. Give its bark a gentle touch and listen.”',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-87c65474d78b.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fern points beyond Lantern Clearing. “Those fireflies keep waiting for us instead of flying away. Follow the patient lights first, then see what they are trying to show us.” ✨🌿',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-d51efa3fb16e.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Fern watches the permanent light trail. “They remember the way now. Even when the Woods changes, those little lights keep the Grove feeling close.”',
    path: '/audio/voice/fern/fern-legacy-npc-feedback-d66ed724a48b.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “The striped wind marker is high in Star Dunes. Listen for the one that whistles.”',
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-0e57cc7c3aab.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “Shoreline Surge is ready! Enter the Starlight Beach Cup clubhouse beside Star Dunes to start the race.”',
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-7728aee672cd.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “The marker chose the sea breeze. Follow it to Moonlit Point and look for the place where two breezes meet.”',
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-8ad6e3875ec6.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “Help me test a shoreline route! Start with the striped marker in Star Dunes. If it whistles, follow the breeze to Moonlit Point.”',
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-c9ff81e6c727.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “Fancy another go at Shoreline Surge? Enter the Starlight Beach Cup clubhouse beside Star Dunes.”',
    path: '/audio/voice/skipper/skipper-legacy-npc-feedback-e25130265e9e.mp3',
  },
];

export const VOICE_BINDINGS: Readonly<Record<string, VoiceBinding>> = {
  'dialogue:pebble-odd-things-followup|dialogue-node:pebble-odd-things-followup-1': {
    speakerId: 'character:pebble',
    text: 'Hear that tiny chime from the fountain? That is the sound of three ridiculous pieces being exactly the right pieces. Keep your curiosity display somewhere special.',
    path: '/audio/voice/pebble/pebble-odd-things-followup-1.mp3',
  },
  'dialogue:pebble-odd-things-reminder|dialogue-node:pebble-odd-things-reminder-1': {
    speakerId: 'character:pebble',
    text: 'Still hunting? Try the Glade grass near an old display, the far side of the Story House, and the southern meadow path. The pieces will glint when you are close.',
    path: '/audio/voice/pebble/pebble-odd-things-reminder-1.mp3',
  },
  'dialogue:pebble-odd-things-return|dialogue-node:pebble-odd-things-return-1': {
    speakerId: 'character:pebble',
    text: 'You found all three! Moon-glass, a star screw and a rainbow spring. They are completely mismatched. Wonderful.',
    path: '/audio/voice/pebble/pebble-odd-things-return-1.mp3',
  },
  'dialogue:pebble-odd-things-return|dialogue-node:pebble-odd-things-return-2': {
    speakerId: 'character:pebble',
    text: 'I can make the fountain sing again with these. I also made you a little curiosity display, because good finds deserve somewhere cosy to live.',
    path: '/audio/voice/pebble/pebble-odd-things-return-2.mp3',
  },
  'dialogue:pip-welcome|dialogue-node:pip-welcome-hello': {
    speakerId: 'character:pip',
    text: "Oh! Hello! I'm Pip. I'm a glimmerling. Sorry about the smoke. I was practising a dramatic entrance!",
    path: '/audio/voice/pip/welcome-hello.mp3',
  },
  'dialogue:pip-welcome|dialogue-node:pip-welcome-home': {
    speakerId: 'character:pip',
    text: "Welcome to Moonflower Glade! You're in Unicorn Valley, a province of Everhorn. That cosy cottage is your new home!",
    path: '/audio/voice/pip/pip-welcome-home.mp3',
  },
  'dialogue:pip-welcome|dialogue-node:pip-welcome-explore': {
    speakerId: 'character:pip',
    text: 'First, I spotted a bright green sparkle beside the path. Go and take a look. I will wait right here!',
    path: '/audio/voice/pip/pip-welcome-explore.mp3',
  },
  'dialogue:pip-first-discovery|dialogue-node:pip-found-sparkle': {
    speakerId: 'character:pip',
    text: 'You found the Moonflower Sparkle! I knew it would like you.',
    path: '/audio/voice/pip/pip-found-sparkle.mp3',
  },
  'dialogue:pip-first-discovery|dialogue-node:pip-next-mystery': {
    speakerId: 'character:pip',
    text: 'Come and talk to me. I noticed something else strange near the stream, and I think we have a mystery to solve.',
    path: '/audio/voice/pip/pip-next-mystery.mp3',
  },
  'dialogue:pip-strange-egg-intro|dialogue-node:pip-strange-egg-intro-1': {
    speakerId: 'character:pip',
    text: 'You found the sparkle! The old lights in the Valley used to answer each other. Listen. Today they are quiet.',
    path: '/audio/voice/pip/pip-strange-egg-intro-1.mp3',
  },
  'dialogue:pip-strange-egg-intro|dialogue-node:pip-strange-egg-intro-2': {
    speakerId: 'character:pip',
    text: 'A silver feather is caught in the reeds on the LEFT bank of the stream, just NORTH of the bridge. I do not know what left it there.',
    path: '/audio/voice/pip/pip-strange-egg-intro-2.mp3',
  },
  'dialogue:pip-strange-egg-intro|dialogue-node:pip-strange-egg-intro-3': {
    speakerId: 'character:pip',
    text: 'Let us follow the clues together. Start with that feather. If you get lost, come back and ask me.',
    path: '/audio/voice/pip/pip-strange-egg-intro-3.mp3',
  },
  'dialogue:pip-strange-egg-searching|dialogue-node:pip-strange-egg-searching-1': {
    speakerId: 'character:pip',
    text: 'We are still following the mysterious trail. Look for the only clue that is gently glowing, or come back to me if you need a hint.',
    path: '/audio/voice/pip/pip-strange-egg-searching-1.mp3',
  },
  'dialogue:pip-strange-egg-feather|dialogue-node:pip-strange-egg-feather-1': {
    speakerId: 'character:pip',
    text: 'First clue: find the SILVER FEATHER caught in the reeds on the left bank of the stream, just north of the bridge.',
    path: '/audio/voice/pip/pip-strange-egg-feather-1.mp3',
  },
  'dialogue:pip-strange-egg-moss|dialogue-node:pip-strange-egg-moss-1': {
    speakerId: 'character:pip',
    text: 'That feather points across the water. Cross the bridge and look for a patch of WARM MOON-MOSS beside the reeds on the far bank.',
    path: '/audio/voice/pip/pip-strange-egg-moss-1.mp3',
  },
  'dialogue:pip-strange-egg-tracks|dialogue-node:pip-strange-egg-tracks-1': {
    speakerId: 'character:pip',
    text: 'Something rested in that warm moss. Look just south-east of it for tiny STAR-SHAPED TRACKS in the grass, heading towards Moonflower Field.',
    path: '/audio/voice/pip/pip-strange-egg-tracks-1.mp3',
  },
  'dialogue:pip-strange-egg-egg|dialogue-node:pip-strange-egg-egg-1': {
    speakerId: 'character:pip',
    text: 'The little tracks lead straight into Moonflower Field. Follow them into the flowers and look for whatever is hiding at the end.',
    path: '/audio/voice/pip/pip-strange-egg-egg-1.mp3',
  },
  'dialogue:pip-strange-egg-return|dialogue-node:pip-strange-egg-return-1': {
    speakerId: 'character:pip',
    text: 'You found an EGG at the end of the tracks! I knew this trail was leading somewhere important.',
    path: '/audio/voice/pip/pip-strange-egg-return-1.mp3',
  },
  'dialogue:pip-strange-egg-return|dialogue-node:pip-strange-egg-return-2': {
    speakerId: 'character:pip',
    text: 'Check the egg in your Cottage nest. Then inspect the carved spirals on the Hollow Tree beside the Sunbeam Village sign.',
    path: '/audio/voice/pip/pip-strange-egg-return-2.mp3',
  },
  'dialogue:pip-strange-egg-found|dialogue-node:pip-strange-egg-found-1': {
    speakerId: 'character:pip',
    text: 'The egg is safe in your Cottage. Inspect the carved spirals on the Hollow Tree by the Sunbeam Village sign.',
    path: '/audio/voice/pip/pip-strange-egg-found-1.mp3',
  },
  'dialogue:pip-nook-light-found|dialogue-node:pip-nook-light-found-1': {
    speakerId: 'character:pip',
    text: 'The Star Jar shone like the egg! Follow the Sunbeam Village sign. I’ll wait just inside, beside the path.',
    path: '/audio/voice/pip/pip-nook-light-found-1.mp3',
  },
  'dialogue:pip-strange-egg-warm|dialogue-node:pip-strange-egg-warm-1': {
    speakerId: 'character:pip',
    text: 'The egg is warm now! Have another adventure somewhere in the valley, then come back to the cottage and check it again.',
    path: '/audio/voice/pip/pip-strange-egg-warm-1.mp3',
  },
  'dialogue:pip-strange-egg-glowing|dialogue-node:pip-strange-egg-glowing-1': {
    speakerId: 'character:pip',
    text: 'It is glowing! Whatever is inside definitely likes hearing about your adventures. One more adventure might make something happen.',
    path: '/audio/voice/pip/pip-strange-egg-glowing-1.mp3',
  },
  'dialogue:pip-strange-egg-cracking|dialogue-node:pip-strange-egg-cracking-1': {
    speakerId: 'character:pip',
    text: 'There is a tiny crack in the shell! Do one more adventure, then hurry back and inspect the egg. I think it is nearly ready.',
    path: '/audio/voice/pip/pip-strange-egg-cracking-1.mp3',
  },
  'dialogue:pip-strange-egg-hatch-ready|dialogue-node:pip-strange-egg-hatch-ready-1': {
    speakerId: 'character:pip',
    text: 'The shell is wobbling! Go inside your cottage and check the nest. I think somebody is ready to meet you!',
    path: '/audio/voice/pip/pip-strange-egg-hatch-ready-1.mp3',
  },
  'dialogue:pip-strange-egg-hatched|dialogue-node:pip-strange-egg-hatched-1': {
    speakerId: 'character:pip',
    text: 'Luma chose you! I knew that funny little feather trail was leading us to someone wonderful.',
    path: '/audio/voice/pip/pip-strange-egg-hatched-1.mp3',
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
  'dialogue:willow-moonflowers-returning-followup|dialogue-node:willow-moonflowers-returning-followup-1':
    {
      speakerId: 'character:willow',
      text: 'You came back! The moonflowers have been glowing all morning. I think they remember you too.',
      path: '/audio/voice/willow/willow-moonflowers-returning-followup-1.mp3',
    },
  'dialogue:willow-moonflowers-good-friend-followup|dialogue-node:willow-moonflowers-good-friend-followup-1':
    {
      speakerId: 'character:willow',
      text: 'There you are! I saved the brightest little patch for when you visited. It always makes me think of our adventure.',
      path: '/audio/voice/willow/willow-moonflowers-good-friend-followup-1.mp3',
    },
  'dialogue:willow-cottage-visit|dialogue-node:willow-cottage-visit-1': {
    speakerId: 'character:willow',
    text: 'I hoped I might find you at home. After our moonflowers settled into the garden, I wanted to see the cottage they glow beside.',
    path: '/audio/voice/willow/willow-cottage-visit-1.mp3',
  },
  'dialogue:willow-cottage-visit|dialogue-node:willow-cottage-visit-2': {
    speakerId: 'character:willow',
    text: 'It already feels peaceful here. I think a home grows a little at a time, just like a garden.',
    path: '/audio/voice/willow/willow-cottage-visit-2.mp3',
  },
  'dialogue:willow-cottage-visit-decorated|dialogue-node:willow-cottage-visit-decorated-1': {
    speakerId: 'character:willow',
    text: 'Oh, you have been making this place your own! I love seeing the things you chose living beside the moonflower garden.',
    path: '/audio/voice/willow/willow-cottage-visit-decorated-1.mp3',
  },
  'dialogue:willow-cottage-visit-decorated|dialogue-node:willow-cottage-visit-decorated-2': {
    speakerId: 'character:willow',
    text: 'That is the nicest thing about visiting a friend. Their home tells you little stories about them without saying a word.',
    path: '/audio/voice/willow/willow-cottage-visit-decorated-2.mp3',
  },
  'dialogue:nova-cottage-visit|dialogue-node:nova-cottage-visit-1': {
    speakerId: 'character:nova',
    text: 'Surprise visit! Ever since our first Rainbow Run opened the way to Sunrise Sprint, I have wanted to see where my racing friend winds down.',
    path: '/audio/voice/nova/nova-cottage-visit-1.mp3',
  },
  'dialogue:nova-cottage-visit|dialogue-node:nova-cottage-visit-2': {
    speakerId: 'character:nova',
    text: 'Very cosy. A perfect place to rest your hooves before we race again whenever you feel like it.',
    path: '/audio/voice/nova/nova-cottage-visit-2.mp3',
  },
  'dialogue:nova-cottage-visit-ribbon|dialogue-node:nova-cottage-visit-ribbon-1': {
    speakerId: 'character:nova',
    text: 'You put a Rainbow Run prize on display! I knew I recognised that flash of ribbon the second I came through the door.',
    path: '/audio/voice/nova/nova-cottage-visit-ribbon-1.mp3',
  },
  'dialogue:nova-cottage-visit-ribbon|dialogue-node:nova-cottage-visit-ribbon-2': {
    speakerId: 'character:nova',
    text: 'Now your cottage remembers the race too. That makes this feel like a proper racing-friend headquarters.',
    path: '/audio/voice/nova/nova-cottage-visit-ribbon-2.mp3',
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
  catalogue: readonly AudioCatalogueEntry[] = VOICE_CATALOGUE,
): string | null {
  const text = node.type === 'line' ? node.text : node.prompt;
  const binding =
    dialogueId === 'dialogue:world-conversation-short'
      ? String(node.id) === 'world-conversation:short-line' && node.type === 'line'
        ? SHORT_VOICE_BINDINGS.find(
            (candidate) => candidate.speakerId === node.speakerId && candidate.text === text,
          )
        : undefined
      : dialogueId === 'dialogue:world-conversation-choice'
        ? CHOICE_VOICE_BINDINGS.find(
            (candidate) =>
              candidate.speakerId === node.speakerId &&
              candidate.text === text &&
              (candidate.kind === 'choice'
                ? node.type === 'choice' && String(node.id) === 'world-conversation:short-choice'
                : node.type === 'line' &&
                  /^world-conversation:short-choice:follow-up:\d+$/.test(String(node.id))),
          )
        : bindings[`${dialogueId}|${node.id}`];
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

export function resolveLegacyNpcVoiceBinding(
  speakerId: string,
  text: string,
  catalogue: readonly AudioCatalogueEntry[] = VOICE_CATALOGUE,
): string | null {
  const binding = LEGACY_NPC_VOICE_BINDINGS.find(
    (item) => item.speakerId === speakerId && item.text === text,
  );
  if (!binding || !/^\/audio\/voice\/[a-z0-9/-]+\.mp3$/.test(binding.path)) return null;
  const id = `voice:${binding.path.slice('/audio/voice/'.length, -4)}`;
  return catalogue.some((asset) => asset.id === id && asset.path === binding.path)
    ? binding.path
    : null;
}
