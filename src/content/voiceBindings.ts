import { formatShimmers } from '../game/economy/formatShimmers';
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
// Frozen recording amount, intentionally independent of future live ferry prices.
const RECORDED_MARINA_FARE = 5;
export const SHORT_VOICE_BINDINGS: readonly VoiceBinding[] = [
  {
    speakerId: 'resident:birdie',
    text: 'A gentle putt is often better than a huge one. Try the Practice Green first!',
    path: '/audio/voice/birdie/birdie-golf-bd846ed250a9.mp3',
  },
  {
    speakerId: 'resident:birdie',
    text: 'If the shell is in your way, try banking a gentle shot off the top rail.',
    path: '/audio/voice/birdie/birdie-golf-5366ec3ee2d2.mp3',
  },
  {
    speakerId: 'resident:dimple',
    text: 'The spring drums make the ball zoom! I like seeing how many it can bounce off.',
    path: '/audio/voice/dimple/dimple-golf-2d61ae68ba0b.mp3',
  },
  {
    speakerId: 'resident:dimple',
    text: 'On Star Bridge, aim for both wooden crossings so your ball stays dry.',
    path: '/audio/voice/dimple/dimple-golf-9e6187e8d791.mp3',
  },
  {
    speakerId: 'resident:caddie',
    text: 'Look for the matching portal letters on the last hole. The arrow shows which way the ball will come out.',
    path: '/audio/voice/caddie/caddie-golf-916ce210633e.mp3',
  },
  {
    speakerId: 'resident:caddie',
    text: 'The moving pearl on Tide Gate leaves a gap. Take your shot when it swings away.',
    path: '/audio/voice/caddie/caddie-golf-f0d887352c29.mp3',
  },
  {
    speakerId: 'resident:cardamom',
    text: 'Berry buns, star biscuits and pink lemonade. Which would you pick for a race-day picnic?',
    path: '/audio/voice/cardamom/cardamom-newcast-d1f022d56d35.mp3',
  },
  // Exact approved legacy champion captions now play in standard dialogue cards.
  {
    speakerId: 'resident:aurora',
    text: 'Aurora: I travelled from the Blossom Highlands after winning my mountain Cup. The Valley is beautiful!',
    path: '/audio/voice/aurora/aurora-visitor-05cbd747d2f8.mp3',
  },
  {
    speakerId: 'resident:glimmer',
    text: 'Glimmer: I won the Snowbell Cup. Now I must learn how to surf!',
    path: '/audio/voice/glimmer/glimmer-visitor-99bfd200939c.mp3',
  },
  {
    speakerId: 'resident:sunburst',
    text: 'Sunburst: I won the Golden Sands Cup. I cannot wait for the Grand Prix!',
    path: '/audio/voice/sunburst/sunburst-visitor-170019139570.mp3',
  },
  {
    speakerId: 'resident:thistle',
    text: 'Thistle: I came from the Emerald Hills Cup. My friends are cheering for every racer.',
    path: '/audio/voice/thistle/thistle-visitor-a60924efd5f7.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Help me test a shoreline route! First listen to the striped wind marker in Star Dunes, then feel the breeze at Moonlit Point. Bring both clues back to me to open Shoreline Surge.',
    path: '/audio/voice/skipper/skipper-repair-dc132b976f25.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '0 of 2 wind clues. Listen to the striped marker high in Star Dunes. It tells you which way the sea breeze is blowing.',
    path: '/audio/voice/skipper/skipper-repair-5e23ca641e5f.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '1 of 2 wind clues. Follow the sea breeze south to Moonlit Point and feel where the two breezes cross.',
    path: '/audio/voice/skipper/skipper-repair-142147c8b074.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '2 of 2 wind clues! Bring them back to me or my route sketch in Star Dunes.',
    path: '/audio/voice/skipper/skipper-repair-ebf438146c4a.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'Shoreline Surge is ready! Your two clues gave us a safe shoreline route. Enter the Starlight Beach Cup clubhouse beside Star Dunes to start the race. Your route card is in your bag.',
    path: '/audio/voice/skipper/skipper-repair-3c1661be6996.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Look for a green glimmer below Moonlit Point at Starlight Beach. Choose Look closely.',
    path: '/audio/voice/pip/pip-repair-9fccdbe38bb7.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Show the shell-glimmer to Coral at Shell Cove. Choose Ask Coral.',
    path: '/audio/voice/pip/pip-repair-743686a80d69.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Take Coral’s clue to Lumi by the Starwell in Whispering Woods. Choose Ask Lumi.',
    path: '/audio/voice/pip/pip-repair-cab5068c969b.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Compare the glimmer with the reflection in the Starwell.',
    path: '/audio/voice/pip/pip-repair-59acf2899047.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Tell Coral what the Starwell showed you at Shell Cove. Choose Tell Coral.',
    path: '/audio/voice/pip/pip-repair-ebc4be35ffa3.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Visit Coral’s shell table at Shell Cove on Starlight Beach. Help her finish the three-shell story.',
    path: '/audio/voice/pip/pip-repair-95f46707db0d.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Follow Lumi’s lights in Whispering Woods to find the Starwell.',
    path: '/audio/voice/pip/pip-repair-239c6a1e5f5c.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Talk to Lumi in Whispering Woods and finish the whole conversation about the Starwell.',
    path: '/audio/voice/pip/pip-repair-93e10889adb8.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Follow the Patient light trail at Lantern Clearing, just west of Firefly Grove.',
    path: '/audio/voice/pip/pip-repair-88e61f78737b.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Enter Firefly Grove and touch the bark of the Ancient Friendly Tree.',
    path: '/audio/voice/pip/pip-repair-d395ce08c25b.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Inside Firefly Grove, find the lantern plant and choose Watch the lights.',
    path: '/audio/voice/pip/pip-repair-86adf778cb87.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Talk to Fern at Lantern Clearing in Whispering Woods to start Fireflies Know the Way.',
    path: '/audio/voice/pip/pip-repair-e147938bb930.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Find Echo in Crystal Brook and finish the Crystal Song.',
    path: '/audio/voice/pip/pip-repair-a7b9fad20eb1.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'See the arch with the golden notes? Go inside and play Crystalarium at the table. Grow and merge matching crystals, then make your first offering. I’ll meet you by the singing pool.',
    path: '/audio/voice/echo/echo-repair-bfe8305a8e87.mp3',
  },
  {
    speakerId: 'character:pip',
    text: 'Go inside the Crystal Grotto in Crystal Brook. Make your first Crystalarium offering at the table, then play the song with Echo.',
    path: '/audio/voice/pip/pip-repair-8319358301b5.mp3',
  },
  {
    speakerId: 'resident:sunny',
    text: 'Nova is enjoying a picnic on Picnic Hill in Rainbow Meadow. Ask her to meet you here for your first run.',
    path: '/audio/voice/sunny/sunny-repair-4798e681e523.mp3',
  },
  {
    speakerId: 'resident:sunny',
    text: 'Nova is visiting your Moonflower Cottage. Go and say hello, and she’ll come back to the race hub afterwards.',
    path: '/audio/voice/sunny/sunny-repair-e66ce32f79d5.mp3',
  },
  {
    speakerId: 'resident:daisy',
    text: 'Nova is enjoying a picnic on Picnic Hill in Rainbow Meadow. Ask her to meet you here for your first run.',
    path: '/audio/voice/daisy/daisy-repair-5c8ed8145384.mp3',
  },
  {
    speakerId: 'resident:daisy',
    text: 'Nova is visiting your Moonflower Cottage. Go and say hello, and she’ll come back to the race hub afterwards.',
    path: '/audio/voice/daisy/daisy-repair-5e5618be43d5.mp3',
  },
  {
    speakerId: 'character:pebble',
    text: 'The fountain needs three odd parts! Look south-west of Little Bridge in the Glade, just east of Bluebell Cottage in Sunbeam, and on the south-east edge of Picnic Hill in the Meadow. Bring all three to me.',
    path: '/audio/voice/pebble/pebble-repair-9c34dfc21db3.mp3',
  },
  {
    speakerId: 'character:ripple',
    text: 'Hello! I am Ripple. The Brook has lost part of its song. Find two Singing Shells: one above and to the right of my overlook, and one on the grass south of the lower pool. Walk right up to each shell to collect it, then come back to me.',
    path: '/audio/voice/ripple/ripple-repair-c97bf4b23951.mp3',
  },
  {
    speakerId: 'character:pebble',
    text: 'Still looking for the Moon-glass Washer? Follow the west bank of the Glade stream south from Little Bridge. Look for a little round glint in the grass.',
    path: '/audio/voice/pebble/pebble-repair-643892b8ad7f.mp3',
  },
  {
    speakerId: 'character:pebble',
    text: 'The Star-headed Screw is just east of Bluebell Cottage, well south of the Story House. Look between the cottages and the playground.',
    path: '/audio/voice/pebble/pebble-repair-9cab3716bd9d.mp3',
  },
  {
    speakerId: 'character:pebble',
    text: 'The Rainbow Spring is on the south-east edge of Picnic Hill in Rainbow Meadow, just below the picnic spot.',
    path: '/audio/voice/pebble/pebble-repair-3d26de7dd569.mp3',
  },
  {
    speakerId: 'character:pebble',
    text: 'You have all three peculiar pieces! Bring them to me by the Sunbeam Fountain.',
    path: '/audio/voice/pebble/pebble-repair-d201d0915b8f.mp3',
  },
  {
    speakerId: 'character:ripple',
    text: 'Look above and to the right of my overlook for the Singing Shell by the reeds. Walk right up to the little pearly shell.',
    path: '/audio/voice/ripple/ripple-repair-4af0a34edc80.mp3',
  },
  {
    speakerId: 'character:ripple',
    text: 'Look on the grassy bank south and a little east of the lower pool, not in the water. Walk right up to the Singing Shell.',
    path: '/audio/voice/ripple/ripple-repair-ecd24503fe38.mp3',
  },
  {
    speakerId: 'character:ripple',
    text: 'You already have both Singing Shells in your bag! Talk to me so we can restore the Brook song.',
    path: '/audio/voice/ripple/ripple-repair-c534c40217d0.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: '0 of 3 corners found. First clue: read the Village notice board, where the notices are pinned in the square.',
    path: '/audio/voice/tansy/tansy-repair-6df5b0d04c92.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: '0 of 3 corners found. First clue: read the Village notice board, where the notices are pinned in the square.',
    path: '/audio/voice/tansy/tansy-repair-6df5b0d04c92.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: '1 of 3 corners found. Next: go inside Sunbeam Bakery and search the recipe shelf for a papery bookmark.',
    path: '/audio/voice/tansy/tansy-repair-4ee39eadf4b8.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: '1 of 3 corners found. Next: go inside Sunbeam Bakery and search the recipe shelf for a papery bookmark.',
    path: '/audio/voice/tansy/tansy-repair-4ee39eadf4b8.mp3',
  },
  {
    speakerId: 'character:tansy',
    text: '2 of 3 corners found. Last clue: inspect the sunny little sundial in the Village square.',
    path: '/audio/voice/tansy/tansy-repair-a0eeac46bf21.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: '2 of 3 corners found. Last clue: inspect the sunny little sundial in the Village square.',
    path: '/audio/voice/tansy/tansy-repair-a0eeac46bf21.mp3',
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
    speakerId: 'character:nova',
    text: 'We are all going to the Grand Final! See you at the starting gate.',
    path: '/audio/voice/nova/nova-short-1db710239d0b.mp3',
  },
  {
    speakerId: 'character:nova',
    text: 'The biggest race of our lives! Meet me at the stadium when you are ready.',
    path: '/audio/voice/nova/nova-short-31ed655736eb.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'Which colour would you choose? I like the purple one. First place in the Grand Final earns the Champion Unicart.',
    path: '/audio/voice/bean/bean-short-5a8ec05e83ab.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'That’s the Champion Unicart you earned at the Grand Final. It’s already in your Bag. Visit Bean to change the paint and accessories.',
    path: '/audio/voice/bean/bean-short-d34935714312.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'Here are the Blossom, Crystal and Golden display karts. Win the Valley Grand Final and your Champion Unicart will take pride of place beside them.',
    path: '/audio/voice/bean/bean-short-f9e6d46b6948.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'Gallop, surf and drive! I have been practising all three.',
    path: '/audio/voice/breeze/breeze-short-6ce69c2d703d.mp3',
  },
  {
    speakerId: 'resident:breeze',
    text: 'Ready for the biggest race in the Valley? Good luck!',
    path: '/audio/voice/breeze/breeze-short-ce58395bb410.mp3',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Berry buns, star biscuits and pink lemonade. Which would you pick for a race-day picnic?',
    path: '/audio/voice/cinnamon/cinnamon-short-d3cc473ea5d6.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'Galloping, surfing and driving in one race. I cannot wait!',
    path: '/audio/voice/clover/clover-short-6b7285013a6f.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'I like to explore the village before the starting bell. Good luck!',
    path: '/audio/voice/clover/clover-short-f45a0a0fd9db.mp3',
  },
  {
    speakerId: 'resident:copper',
    text: 'The Return Express will be here whenever you are ready.',
    path: '/audio/voice/copper/copper-short-33ea2ddf60b7.mp3',
  },
  {
    speakerId: 'resident:coral',
    text: 'The surfing stage will be amazing. Good luck!',
    path: '/audio/voice/coral/coral-short-f96e523378ab.mp3',
  },
  {
    speakerId: 'resident:echo',
    text: 'Listen to everyone cheering at the stadium.',
    path: '/audio/voice/echo/echo-short-20fb1720bfb8.mp3',
  },
  {
    speakerId: 'resident:fern',
    text: 'Look at that enormous trophy! I wonder who will win.',
    path: '/audio/voice/fern/fern-short-e7e59f052252.mp3',
  },
  {
    speakerId: 'resident:hornsmith',
    text: 'The door is stuck. Please try again.',
    path: '/audio/voice/hornsmith/hornsmith-short-1d7ff3275037.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'All the regional flags look magnificent together.',
    path: '/audio/voice/juniper/juniper-short-694312a774bd.mp3',
  },
  {
    speakerId: 'resident:maple',
    text: 'Cinnamon brought berry buns to the Victory Café. Just follow the lit door!',
    path: '/audio/voice/maple/maple-short-c9adee55b492.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'Here is your ticket! It is safe in your bag. See you when the ferry opens!',
    path: '/audio/voice/marina/marina-short-44040f1d7c71.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: `You need ${formatShimmers(RECORDED_MARINA_FARE)} for a ticket. No worries, enjoy the beach!`,
    path: '/audio/voice/marina/marina-short-4f6e4dc7974e.mp3',
  },
  {
    speakerId: 'resident:poppy',
    text: 'We came to cheer on the champions!',
    path: '/audio/voice/poppy/poppy-short-911681982b2e.mp3',
  },
  {
    speakerId: 'resident:quill',
    text: 'The Athletes Clubhouse is a lovely place to meet new friends.',
    path: '/audio/voice/quill/quill-short-bda6c8349a59.mp3',
  },
  {
    speakerId: 'resident:sandy',
    text: 'Have a look at the Unicarts before you race.',
    path: '/audio/voice/sandy/sandy-short-51ef2fef5c3c.mp3',
  },
  {
    speakerId: 'resident:seaglass',
    text: 'There are so many talented racers here from beyond the Valley.',
    path: '/audio/voice/seaglass/seaglass-short-9f014e91f790.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: 'You made it all the way from the Beach. I am proud of you!',
    path: '/audio/voice/skipper/skipper-short-29c1fe7160f3.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'Welcome back, Champion of the Valley! That golden Cup is yours to be proud of.',
    path: '/audio/voice/splash/splash-short-77ae58c6e48f.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'Four Cups, four places: Rainbow Meadow, Crystal Brook, Whispering Woods and Starlight Beach. Finish all sixteen events to ride the Express.',
    path: '/audio/voice/splash/splash-short-7bf4137e67e0.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'You finished the Grand Final! All three stages. Fancy another lap sometime?',
    path: '/audio/voice/splash/splash-short-8fa209c74fc0.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'Hello, finalist! First you gallop, then you surf, and then you drive. I’ll be cheering for you!',
    path: '/audio/voice/splash/splash-short-bf6868f68940.mp3',
  },
  {
    speakerId: 'resident:tansy',
    text: 'Welcome! Every champion gets a warm welcome here.',
    path: '/audio/voice/tansy/tansy-short-1154c816e72d.mp3',
  },
  {
    speakerId: 'resident:velvet',
    text: 'Welcome to the village! The stadium is north, past the big gold trophy. The Return Express is south, at the station.',
    path: '/audio/voice/velvet/velvet-short-5544bf1d21fc.mp3',
  },
  {
    speakerId: 'resident:velvet',
    text: 'The stadium is north, past the big gold trophy. The Return Express is south, at the station.',
    path: '/audio/voice/velvet/velvet-short-e07cd5ed004b.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'The yellow flowers are safe today. Probably.',
    path: '/audio/voice/bean/bean-short-b6989740227e.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'We invented a game where every pink flower is lava. The rules keep changing.',
    path: '/audio/voice/bean/bean-short-dab5ae12c9e2.mp3',
  },
  {
    speakerId: 'resident:bean',
    text: 'I make the games and everyone else keeps adding better rules.',
    path: '/audio/voice/bean/bean-short-f9ede63217dd.mp3',
  },
  {
    speakerId: 'resident:bluebell',
    text: 'I keep trying to draw the clouds before they change shape. The clouds keep winning.',
    path: '/audio/voice/bluebell/bluebell-short-0db543ba8748.mp3',
  },
  {
    speakerId: 'resident:bluebell',
    text: 'The evening breeze is the best one for testing chimes. It never rings two days exactly the same.',
    path: '/audio/voice/bluebell/bluebell-short-31bf9947b83b.mp3',
  },
  {
    speakerId: 'resident:bluebell',
    text: 'If you hear a tiny bell after sunset, that is probably me deciding one more adjustment is absolutely necessary.',
    path: '/audio/voice/bluebell/bluebell-short-884179f8fcb3.mp3',
  },
  {
    speakerId: 'resident:copper',
    text: 'I keep checking the departures board. One day it will be full of exciting places to visit.',
    path: '/audio/voice/copper/copper-short-06f02e57b333.mp3',
  },
  {
    speakerId: 'resident:copper',
    text: 'No trains are running just yet. We are getting the railway ready for a future update!',
    path: '/audio/voice/copper/copper-short-7dee8d5f990f.mp3',
  },
  {
    speakerId: 'resident:copper',
    text: 'Welcome to Starlight Station! Platform 1 is open for exploring, but the railway is not running yet.',
    path: '/audio/voice/copper/copper-short-b98f2aa03f31.mp3',
  },
  {
    speakerId: 'resident:daisy',
    text: 'I keep the Cup scores here. What would you like to know?',
    path: '/audio/voice/daisy/daisy-short-9311c770b11f.mp3',
  },
  {
    speakerId: 'resident:daisy',
    text: 'I’ve got time for a racing tip while you’re here.',
    path: '/audio/voice/daisy/daisy-short-ed1114784ea9.mp3',
  },
  {
    speakerId: 'resident:facet',
    text: 'Try the Lantern Trail if you fancy a ride without the other racers.',
    path: '/audio/voice/facet/facet-short-82a1e5ec0dbc.mp3',
  },
  {
    speakerId: 'resident:facet',
    text: 'Those shiny paths are full of sparkles. See how many you can spot!',
    path: '/audio/voice/facet/facet-short-e681cb126b36.mp3',
  },
  {
    speakerId: 'resident:glint',
    text: 'You can try an event again whenever you feel like it.',
    path: '/audio/voice/glint/glint-short-34eb819a9543.mp3',
  },
  {
    speakerId: 'resident:glint',
    text: 'The Cup board shows your best result for each event. Come have a look!',
    path: '/audio/voice/glint/glint-short-ce80f0d5d3e9.mp3',
  },
  {
    speakerId: 'resident:lulu',
    text: 'I counted three different ways to say whoosh on the slide.',
    path: '/audio/voice/lulu/lulu-short-afedcf0871dd.mp3',
  },
  {
    speakerId: 'resident:lulu',
    text: 'I am practising my fastest slide. I think the whoosh is the important part.',
    path: '/audio/voice/lulu/lulu-short-d6173fd04674.mp3',
  },
  {
    speakerId: 'resident:lulu',
    text: 'The top of the slide is the best lookout in the playground.',
    path: '/audio/voice/lulu/lulu-short-ea7252f72b5d.mp3',
  },
  {
    speakerId: 'resident:milo',
    text: 'The best seesaw bounce is the one where both unicorns start laughing.',
    path: '/audio/voice/milo/milo-short-2ce3bc2073b3.mp3',
  },
  {
    speakerId: 'resident:milo',
    text: 'I saw three matching moons on the reels!',
    path: '/audio/voice/milo/milo-short-5cb1d725b762.mp3',
  },
  {
    speakerId: 'resident:milo',
    text: 'I can almost make the seesaw land perfectly level.',
    path: '/audio/voice/milo/milo-short-85ecb17c54a7.mp3',
  },
  {
    speakerId: 'resident:milo',
    text: 'Bean says faster is better. I think higher is better.',
    path: '/audio/voice/milo/milo-short-93c587b848bb.mp3',
  },
  {
    speakerId: 'resident:poppy',
    text: 'The climbing frame is a castle today. Tomorrow it might be a cloud.',
    path: '/audio/voice/poppy/poppy-short-085e00dd2b53.mp3',
  },
  {
    speakerId: 'resident:poppy',
    text: 'I am trying to invent a route that uses every single bar.',
    path: '/audio/voice/poppy/poppy-short-6c90c34a7c5d.mp3',
  },
  {
    speakerId: 'resident:poppy',
    text: 'I like watching the pearl go splash when I miss.',
    path: '/audio/voice/poppy/poppy-short-89428af1127a.mp3',
  },
  {
    speakerId: 'resident:poppy',
    text: 'I can get all the way across the climbing frame without touching the grass!',
    path: '/audio/voice/poppy/poppy-short-afb15c867195.mp3',
  },
  {
    speakerId: 'resident:rosehip',
    text: 'I always mean to take a short valley walk. Somehow I come home with three pockets full of petals.',
    path: '/audio/voice/rosehip/rosehip-short-0d15b1ec9357.mp3',
  },
  {
    speakerId: 'resident:rosehip',
    text: 'Bean is very enthusiastic about helping with watering. The plants are still recovering.',
    path: '/audio/voice/rosehip/rosehip-short-53ec4e09dd1a.mp3',
  },
  {
    speakerId: 'resident:rosehip',
    text: 'The tea tastes best when the windows are open and the garden has just gone quiet.',
    path: '/audio/voice/rosehip/rosehip-short-558cc7454f2a.mp3',
  },
  {
    speakerId: 'resident:sandy',
    text: 'I can make hoofprints in a perfect circle. Almost perfect.',
    path: '/audio/voice/sandy/sandy-short-1e34e7bf17b3.mp3',
  },
  {
    speakerId: 'resident:sandy',
    text: 'We are playing chase the sunshine! I think the sunshine is winning.',
    path: '/audio/voice/sandy/sandy-short-474adb05900f.mp3',
  },
  {
    speakerId: 'resident:sandy',
    text: 'Try bouncing your puck off the side rail to get around the Harbour Keeper!',
    path: '/audio/voice/sandy/sandy-short-b923d34b0e19.mp3',
  },
  {
    speakerId: 'resident:seaglass',
    text: 'I came for a peaceful seaside stroll. I might stay for the sunset.',
    path: '/audio/voice/seaglass/seaglass-short-66c053223961.mp3',
  },
  {
    speakerId: 'resident:seaglass',
    text: 'Every bit of sea glass was once something quite different. The sea makes lovely surprises.',
    path: '/audio/voice/seaglass/seaglass-short-f4bd19bd6585.mp3',
  },
  {
    speakerId: 'resident:shellby',
    text: 'Catch some air on your board, then try a trick. A good landing gives you a boost!',
    path: '/audio/voice/shellby/shellby-short-2cd418950280.mp3',
  },
  {
    speakerId: 'resident:shellby',
    text: 'The race records board shows how you are doing in all four events.',
    path: '/audio/voice/shellby/shellby-short-8e63b393e042.mp3',
  },
  {
    speakerId: 'resident:shellby',
    text: 'Welcome to the Beach Cup! Two races on the sand, two out on the waves.',
    path: '/audio/voice/shellby/shellby-short-ea7e2d0d63b4.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'Sandy made up the rules and I forgot them already.',
    path: '/audio/voice/splash/splash-short-3c13dc693529.mp3',
  },
  {
    speakerId: 'resident:splash',
    text: 'You cannot catch me! Unless I stop for a shell, which happens quite a lot.',
    path: '/audio/voice/splash/splash-short-662d881472b2.mp3',
  },
  {
    speakerId: 'resident:sundae',
    text: 'My sandcastle needs seven towers. And a very tiny unicorn door!',
    path: '/audio/voice/sundae/sundae-short-90569a73fc84.mp3',
  },
  {
    speakerId: 'resident:sundae',
    text: 'Splash and Sandy are so fast! I am making shapes in the sand instead.',
    path: '/audio/voice/sundae/sundae-short-bbbfd5ce509e.mp3',
  },
  {
    speakerId: 'resident:sunny',
    text: 'I can help you choose a race or catch up on the Cup.',
    path: '/audio/voice/sunny/sunny-short-0d0efd3c0618.mp3',
  },
  {
    speakerId: 'resident:sunny',
    text: 'Welcome! Pick a gate and give it a go.',
    path: '/audio/voice/sunny/sunny-short-fa8937ae8d33.mp3',
  },
  {
    speakerId: 'resident:sunpetal',
    text: 'The village beds drink a surprising amount of water. I think the flowers are showing off.',
    path: '/audio/voice/sunpetal/sunpetal-short-026117212976.mp3',
  },
  {
    speakerId: 'resident:sunpetal',
    text: 'Muddy boots by the door means it was a productive day. Very muddy boots means I forgot the stepping stones again.',
    path: '/audio/voice/sunpetal/sunpetal-short-948c95bef065.mp3',
  },
  {
    speakerId: 'resident:sunpetal',
    text: 'I save the nicest seeds for little corners nobody expects to find flowers in.',
    path: '/audio/voice/sunpetal/sunpetal-short-e10c2101fa1a.mp3',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'The first tray of berry buns is always the one that makes the whole Bakery smell awake.',
    path: '/audio/voice/cinnamon/cinnamon-short-9112500b747c.mp3',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Maple is my most enthusiastic cake planner and my least reliable sprinkle counter.',
    path: '/audio/voice/cinnamon/cinnamon-short-b63194f8d887.mp3',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'If you hear a tiny bell, the next batch is ready. If you hear a big crash, that was probably a tray.',
    path: '/audio/voice/cinnamon/cinnamon-short-c9346852be62.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'I like doing one slow lap before I race fast.',
    path: '/audio/voice/clover/clover-short-0c357eeddd94.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'Breeze says you found a route with no finish line. That sounds like my kind of race.',
    path: '/audio/voice/clover/clover-short-1e2616edabf9.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'When the Rainbow Meadow Cup gets going, I am absolutely claiming the wobbliest route.',
    path: '/audio/voice/clover/clover-short-68b164e8cdd9.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'I tried following the curve you spotted from the windmill. I got distracted by three excellent flowers.',
    path: '/audio/voice/clover/clover-short-9cfb2a461bbc.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'If you spot Breeze, tell them I am ready for another run!',
    path: '/audio/voice/clover/clover-short-acca0bf9bb84.mp3',
  },
  {
    speakerId: 'resident:clover',
    text: 'The meadow breeze makes every race feel different.',
    path: '/audio/voice/clover/clover-short-e90136740918.mp3',
  },
  {
    speakerId: 'resident:hornsmith',
    text: 'My tools are asleep! Play all three notes with Echo to wake them.',
    path: '/audio/voice/hornsmith/hornsmith-short-58ea687afa24.mp3',
  },
  {
    speakerId: 'resident:hornsmith',
    text: 'Hear that ringing? You woke my hammer! Come inside and pick a design for your horn.',
    path: '/audio/voice/hornsmith/hornsmith-short-b0bdefd6675b.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'The garden smells different now. Sweet, but also a little bit sparkly.',
    path: '/audio/voice/juniper/juniper-short-0b7d09459e27.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'Tiny tracks are much easier to spot when you stop looking for something enormous.',
    path: '/audio/voice/juniper/juniper-short-0cbce359e4ca.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'I found a beetle with a shiny back. It was extremely busy.',
    path: '/audio/voice/juniper/juniper-short-4119f8d2a907.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'I counted seven kinds of petal in that circle and then lost count because a beetle walked past.',
    path: '/audio/voice/juniper/juniper-short-4e35586fda74.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'I saw the moss-tail too! Only for half a second, but half a second definitely counts.',
    path: '/audio/voice/juniper/juniper-short-6320fb0e877b.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: "Willow's moonflowers are doing brilliantly. I counted three tiny new buds!",
    path: '/audio/voice/juniper/juniper-short-63692af17a19.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'Tiny things are easier to notice when you stop walking for a moment.',
    path: '/audio/voice/juniper/juniper-short-80dd6053bb13.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'I am keeping watch for the first butterfly that notices the new flowers.',
    path: '/audio/voice/juniper/juniper-short-83c3d554918d.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'You found the flower circle! The butterflies have been using it like a tiny roundabout.',
    path: '/audio/voice/juniper/juniper-short-d7b40ce8de94.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'I am checking whether moonflowers hum when nobody is looking.',
    path: '/audio/voice/juniper/juniper-short-e63cb0178a7c.mp3',
  },
  {
    speakerId: 'resident:juniper',
    text: 'It really does show up differently when the sky changes. I knew I was not imagining it.',
    path: '/audio/voice/juniper/juniper-short-f21d4e53b63a.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'For now, enjoy a walk along the pier. The sea is beautiful today.',
    path: '/audio/voice/marina/marina-short-1c9fc48f6bac.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'You already have your advance ticket! Keep it safe until the ferry is ready to sail.',
    path: '/audio/voice/marina/marina-short-20a749f4430e.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'You already have your advance ticket. You only need one!',
    path: '/audio/voice/marina/marina-short-3d76ef69491c.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'I cannot check your ticket right now. Try again later.',
    path: '/audio/voice/marina/marina-short-442efd41e881.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'The boat is not ready to go yet. Come back in a future update!',
    path: '/audio/voice/marina/marina-short-520bbd898af2.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'I am checking the ropes and getting Starlight Ferry ready for her first adventure.',
    path: '/audio/voice/marina/marina-short-5ba895b152e9.mp3',
  },
  {
    speakerId: 'resident:marina',
    text: 'I could not save your ticket. No Shimmers were spent. Try again later.',
    path: '/audio/voice/marina/marina-short-e87707f21043.mp3',
  },
  {
    speakerId: 'resident:starling',
    text: 'The prize shelf has one keepsake from each tier and changes each day.',
    path: '/audio/voice/starling/starling-short-42079039af15.mp3',
  },
  {
    speakerId: 'resident:starling',
    text: 'I put a fresh roll of tickets in the machines before the pier opens.',
    path: '/audio/voice/starling/starling-short-a8411fa0bce0.mp3',
  },
  {
    speakerId: 'resident:starling',
    text: 'The little plush clouds make me smile every time the claw scoops one up.',
    path: '/audio/voice/starling/starling-short-beedb06e924d.mp3',
  },
  {
    speakerId: 'resident:velvet',
    text: 'I rearrange the displays whenever inspiration strikes. Inspiration strikes a lot.',
    path: '/audio/voice/velvet/velvet-short-2cfab4213499.mp3',
  },
  {
    speakerId: 'resident:velvet',
    text: 'The best accessory is the one that makes you stand a little taller.',
    path: '/audio/voice/velvet/velvet-short-3cf8e8213515.mp3',
  },
  {
    speakerId: 'resident:velvet',
    text: 'Some treasures only appear after a proper adventure. I think that makes them better.',
    path: '/audio/voice/velvet/velvet-short-71c47485e72f.mp3',
  },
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
    speakerId: 'resident:rosie',
    text: 'Rosie here! Shall we try a new mane and tail?',
    path: '/audio/voice/rosie/rosie-service-choice-35c1f288f369.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:hornsmith',
    text: 'Pick a shape, then layer on colour, metal and a jewel. Would you like to try a design?',
    path: '/audio/voice/hornsmith/hornsmith-service-choice-1908af9a5009.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:sage',
    text: 'A little patience is worth a thousand clever moves. Shall we play chess together?',
    path: '/audio/voice/sage/sage-newcast-c68cbcbee8ee.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:cardamom',
    text: 'Hello, racer! I am Cardamom, Cinnamon’s cousin. Would you like a little race-day treat?',
    path: '/audio/voice/cardamom/cardamom-newcast-6dab5a95d70e.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:daisy',
    text: 'The Cup standings will start once you finish your first event.',
    path: '/audio/voice/daisy/daisy-choice-follow-up-040271f929eb.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:daisy',
    text: 'Try both Meadow races. Every finish gets you closer to the Crystal Cup.',
    path: '/audio/voice/daisy/daisy-choice-follow-up-b2a3844a7dec.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:daisy',
    text: 'It’s a tie at the top! The Cup board has everyone’s points.',
    path: '/audio/voice/daisy/daisy-choice-follow-up-ffb62dcbbf0b.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'character:luma',
    text: 'Lum… Luma!',
    path: '/audio/voice/luma/luma-choice-5256827b44e9.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:marina',
    text: `The boat is not ready to go yet, but you can buy one advance ticket for ${formatShimmers(RECORDED_MARINA_FARE)}. Keep it until we sail!`,
    path: '/audio/voice/marina/marina-choice-c6cae24e0d50.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:starling',
    text: 'Welcome to Starlight Arcade! What can I do for you?',
    path: '/audio/voice/starling/starling-choice-8bc24ec71952.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:sunny',
    text: 'At Sunrise Sprint, jump a little before you reach a log.',
    path: '/audio/voice/sunny/sunny-choice-follow-up-1a24d4e85142.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:sunny',
    text: 'The Cup standings will start once you finish your first event.',
    path: '/audio/voice/sunny/sunny-choice-follow-up-2136b405609c.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:sunny',
    text: 'It’s a tie at the top! The Cup board has everyone’s points.',
    path: '/audio/voice/sunny/sunny-choice-follow-up-6930d309e7a8.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:starling',
    text: 'The prize shelf has one keepsake from each tier and changes each day.',
    path: '/audio/voice/starling/starling-short-42079039af15.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:sunny',
    text: 'Welcome! Pick a gate and give it a go.',
    path: '/audio/voice/sunny/sunny-short-fa8937ae8d33.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:sunny',
    text: 'I can help you choose a race or catch up on the Cup.',
    path: '/audio/voice/sunny/sunny-short-0d0efd3c0618.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:daisy',
    text: 'I keep the Cup scores here. What would you like to know?',
    path: '/audio/voice/daisy/daisy-short-9311c770b11f.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:daisy',
    text: 'I’ve got time for a racing tip while you’re here.',
    path: '/audio/voice/daisy/daisy-short-ed1114784ea9.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Cinnamon smiles from between the counters. “What can I help you with?”',
    path: '/audio/voice/cinnamon/cinnamon-choice-c2acfc0def91.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Maple’s Wobbly Cake is officially a Bakery favourite now. The cake table is always open, and I’ll buy a good bake from you for Shimmer.',
    path: '/audio/voice/cinnamon/cinnamon-choice-follow-up-85b6f1ff1f84.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Maple has been sketching a celebration cake outside. If she recruits you, I have plenty of bowls and absolutely no fear of sprinkles.',
    path: '/audio/voice/cinnamon/cinnamon-choice-follow-up-b1d9eeef2b56.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'That cake is gloriously uneven. Maple is outside and definitely needs to see what you made.',
    path: '/audio/voice/cinnamon/cinnamon-choice-follow-up-d8509ed02cfb.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Maple has left her recipe cards on the Wobbly Cake table. Measure carefully, stir smoothly and build the wobble yourself.',
    path: '/audio/voice/cinnamon/cinnamon-choice-follow-up-e97e93192357.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:cinnamon',
    text: 'Everything on the counter is fresh today. The Berry Buns disappear fastest, but the Cloud Biscuits make the best crumbs.',
    path: '/audio/voice/cinnamon/cinnamon-choice-follow-up-ea0c14328ea4.mp3',
    kind: 'choice-follow-up',
  },
  {
    speakerId: 'resident:velvet',
    text: 'Velvet gives the nearest display a tiny adjustment. “Looking for something special?”',
    path: '/audio/voice/velvet/velvet-choice-a27557b21550.mp3',
    kind: 'choice',
  },
  {
    speakerId: 'resident:velvet',
    text: 'I change the displays whenever the light changes. A ribbon can look completely different in morning sunshine than it does under evening lanterns.',
    path: '/audio/voice/velvet/velvet-choice-follow-up-a34013d03f46.mp3',
    kind: 'choice-follow-up',
  },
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
    speakerId: 'resident:race-announcer',
    text: 'WINNER!',
    path: '/audio/voice/race-announcer/race-announcer-winner-stinger-take2-20270102.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Rooks travel in straight lines: up, down, left or right.',
    path: '/audio/voice/sage/sage-legacy-eb563de97c8e.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Lovely! Your rook travelled straight up the file.',
    path: '/audio/voice/sage/sage-legacy-b0e0876cb4ef.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Bishops glide diagonally and stay on the same colour squares.',
    path: '/audio/voice/sage/sage-legacy-f5609929e51e.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Yes! The bishop followed a diagonal trail.',
    path: '/audio/voice/sage/sage-legacy-4e541d5ca2c8.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Knights jump in an L: two squares one way, then one sideways.',
    path: '/audio/voice/sage/sage-legacy-17b8677a759d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Boing! That was a perfect knight jump.',
    path: '/audio/voice/sage/sage-legacy-9fa9c5546401.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'A pawn may move two squares forward on its very first move if the path is clear.',
    path: '/audio/voice/sage/sage-legacy-9a3709f2edbf.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Great! That pawn used its two-square first move.',
    path: '/audio/voice/sage/sage-legacy-1b5566e5d965.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Capturing removes an opponent piece. First check that your piece can reach it legally.',
    path: '/audio/voice/sage/sage-legacy-d467bf3a082b.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Good spotting! Your bishop followed the diagonal and captured the loose rook.',
    path: '/audio/voice/sage/sage-legacy-a5f01107348e.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'A king is in check when an opponent piece attacks its square.',
    path: '/audio/voice/sage/sage-legacy-15173ce65ead.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Check! Your rook now attacks the black king across the eighth rank.',
    path: '/audio/voice/sage/sage-legacy-6ef73a0b7bd5.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'When your king is in check, the next move must make the king safe.',
    path: '/audio/voice/sage/sage-legacy-ebeec653d32a.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Safe! Your king stepped away from the bishop’s diagonal.',
    path: '/audio/voice/sage/sage-legacy-4c9ea05d587d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Checkmate means the king is in check and has no legal way to become safe.',
    path: '/audio/voice/sage/sage-legacy-8197c944a294.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Checkmate! The queen gives check and your king protects her.',
    path: '/audio/voice/sage/sage-legacy-e150de8623fb.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Before every move, look for pieces you can capture safely.',
    path: '/audio/voice/sage/sage-legacy-ebd486a1e60d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Found it! Your rook travelled straight up and won the loose rook.',
    path: '/audio/voice/sage/sage-legacy-a695a4448f0e.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Check means the king is under attack and must answer the threat.',
    path: '/audio/voice/sage/sage-legacy-89158326b885.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Check! The rook now attacks the king along the eighth rank.',
    path: '/audio/voice/sage/sage-legacy-3e9a49831aea.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'When your king is in check, your next move must remove the attack.',
    path: '/audio/voice/sage/sage-legacy-8f99e7c82c42.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Safe! The king stepped off the rook’s attacking file.',
    path: '/audio/voice/sage/sage-legacy-53ffac892cc3.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Checkmate is a check with no legal escape.',
    path: '/audio/voice/sage/sage-legacy-1c963c919757.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Checkmate! The queen gives check and the king has nowhere safe to go.',
    path: '/audio/voice/sage/sage-legacy-a7a28412f97d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look at the rook and the star. They are on the same file.',
    path: '/audio/voice/sage/sage-legacy-d4c8068eb245.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Which straight line reaches the star?',
    path: '/audio/voice/sage/sage-legacy-d86923f506b4.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Try moving the rook upwards on the D-file.',
    path: '/audio/voice/sage/sage-legacy-52928b4f58a6.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the rook from D4 to D7.',
    path: '/audio/voice/sage/sage-legacy-abd0e7301923.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The star sits diagonally away from the bishop.',
    path: '/audio/voice/sage/sage-legacy-c41e45123435.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Can you trace a sloping line from D4 to the star?',
    path: '/audio/voice/sage/sage-legacy-a02256e6133a.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Follow the diagonal up and to the right.',
    path: '/audio/voice/sage/sage-legacy-3597fad00185.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the bishop from D4 to G7.',
    path: '/audio/voice/sage/sage-legacy-8ac72da37203.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Knights can jump over other pieces and do not move in straight lines.',
    path: '/audio/voice/sage/sage-legacy-abd077f76ebb.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Can you find an L-shape that ends on the star?',
    path: '/audio/voice/sage/sage-legacy-ba008e9c74b0.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the knight from D4 to F5.',
    path: '/audio/voice/sage/sage-legacy-ef37bcbf650b.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The pawn has not moved yet, so it has a special first step available.',
    path: '/audio/voice/sage/sage-legacy-a2295eb8876d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'How far forward may a pawn move on its first move?',
    path: '/audio/voice/sage/sage-legacy-0510ece2fdea.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look two squares ahead on the E-file.',
    path: '/audio/voice/sage/sage-legacy-e1e1e08abc03.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the pawn from E2 to E4.',
    path: '/audio/voice/sage/sage-legacy-fd5b2c81f53b.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The rook and bishop sit on the same diagonal.',
    path: '/audio/voice/sage/sage-legacy-b18f02e2080c.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'What piece can your bishop capture from C4?',
    path: '/audio/voice/sage/sage-legacy-64c0994710d5.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Trace the diagonal through D5 and E6.',
    path: '/audio/voice/sage/sage-legacy-d17201cadb98.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the bishop from C4 to F7.',
    path: '/audio/voice/sage/sage-legacy-15d6563695fc.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The rook attacks along straight rows and files.',
    path: '/audio/voice/sage/sage-legacy-8055a892cfd3.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Which rank contains the black king?',
    path: '/audio/voice/sage/sage-legacy-f89c1d4f439a.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Can your rook reach that rank?',
    path: '/audio/voice/sage/sage-legacy-bd104f8e258c.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the rook from A1 to A8.',
    path: '/audio/voice/sage/sage-legacy-4562dc734a06.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The bishop attacks E1 along a diagonal.',
    path: '/audio/voice/sage/sage-legacy-da7131b412ec.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Which nearby square is not on that diagonal?',
    path: '/audio/voice/sage/sage-legacy-2646746f14c7.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look one square to the right.',
    path: '/audio/voice/sage/sage-legacy-018638de3f8d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the king from E1 to F1.',
    path: '/audio/voice/sage/sage-legacy-e8bba65e91e8.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Your king already controls the escape squares near the black king.',
    path: '/audio/voice/sage/sage-legacy-bdbea1177364.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Where can the queen give a protected check?',
    path: '/audio/voice/sage/sage-legacy-0720bc89b6ec.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look one square above the queen.',
    path: '/audio/voice/sage/sage-legacy-817f07cfc5e3.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the queen from G6 to G7.',
    path: '/audio/voice/sage/sage-legacy-0e21a5a8819a.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'There is a black rook on the same file as your rook.',
    path: '/audio/voice/sage/sage-legacy-e8435c5d97bd.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look all the way from A1 to A8.',
    path: '/audio/voice/sage/sage-legacy-9bb80c35d5f3.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Rooks attack in straight lines.',
    path: '/audio/voice/sage/sage-legacy-488ef1ebd63f.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Where could your rook move to see the king across a row?',
    path: '/audio/voice/sage/sage-legacy-64ff2567d764.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Try reaching the eighth rank.',
    path: '/audio/voice/sage/sage-legacy-e472d379d741.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'The black rook attacks straight down the E-file.',
    path: '/audio/voice/sage/sage-legacy-fa0add24443d.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Which nearby square gets your king off that file?',
    path: '/audio/voice/sage/sage-legacy-852887563dcb.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look one square diagonally up and left.',
    path: '/audio/voice/sage/sage-legacy-9f2bc1e2e084.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Move the king from E1 to D2.',
    path: '/audio/voice/sage/sage-legacy-07a3d9837fe7.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Your king already guards the squares near the black king.',
    path: '/audio/voice/sage/sage-legacy-31a2afcc68e3.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Can the queen give a protected check from the seventh rank?',
    path: '/audio/voice/sage/sage-legacy-74a3625c62fb.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'Look at G7.',
    path: '/audio/voice/sage/sage-legacy-b8a8cbf228c9.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'And the winner is... you! What a spectacular finish!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-24bb19d9f712.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'A huge cheer for our winner! And you take second place. Brilliant racing!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-f9b435390e34.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'A huge cheer for our winner! And you take third place. Wonderful racing!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-ee0dc8c95e35.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'A huge cheer for our winner! Well raced, everyone!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-dd31730bdc9b.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'And the Cup winner is... you! What a magnificent championship!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-3800f9a36f8c.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'We have joint Cup champions! A huge cheer for our winners!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-b2e95801962e.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'And the Grand Final winner is... you! Champion of the Valley!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-94aee6d45a25.mp3',
  },
  {
    speakerId: 'resident:race-announcer',
    text: 'And the winner is... you! What a spectacular practice finish!',
    path: '/audio/voice/race-announcer/race-announcer-newcast-72ab2992f5c4.mp3',
  },
  {
    speakerId: 'resident:sage',
    text: 'We can learn one little idea, try a puzzle, or play a whole game. You choose.',
    path: '/audio/voice/sage/sage-newcast-54ddace8186e.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “Help me test a shoreline route! First listen to the striped wind marker in Star Dunes, then feel the breeze at Moonlit Point. Bring both clues back to me to open Shoreline Surge.”',
    path: '/audio/voice/skipper/skipper-repair-dc132b976f25.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “0 of 2 wind clues. Listen to the striped marker high in Star Dunes. It tells you which way the sea breeze is blowing.”',
    path: '/audio/voice/skipper/skipper-repair-5e23ca641e5f.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “1 of 2 wind clues. Follow the sea breeze south to Moonlit Point and feel where the two breezes cross.”',
    path: '/audio/voice/skipper/skipper-repair-142147c8b074.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “2 of 2 wind clues! Bring them back to me or my route sketch in Star Dunes.”',
    path: '/audio/voice/skipper/skipper-repair-ebf438146c4a.mp3',
  },
  {
    speakerId: 'resident:skipper',
    text: '🪁 Skipper: “Shoreline Surge is ready! Your two clues gave us a safe shoreline route. Enter the Starlight Beach Cup clubhouse beside Star Dunes to start the race. Your route card is in your bag.”',
    path: '/audio/voice/skipper/skipper-repair-3c1661be6996.mp3',
  },
  {
    speakerId: 'resident:aurora',
    text: 'Aurora: I travelled from the Blossom Highlands after winning my mountain Cup. The Valley is beautiful!',
    path: '/audio/voice/aurora/aurora-visitor-05cbd747d2f8.mp3',
  },
  {
    speakerId: 'resident:glimmer',
    text: 'Glimmer: I won the Snowbell Cup. Now I must learn how to surf!',
    path: '/audio/voice/glimmer/glimmer-visitor-99bfd200939c.mp3',
  },
  {
    speakerId: 'resident:sunburst',
    text: 'Sunburst: I won the Golden Sands Cup. I cannot wait for the Grand Prix!',
    path: '/audio/voice/sunburst/sunburst-visitor-170019139570.mp3',
  },
  {
    speakerId: 'resident:thistle',
    text: 'Thistle: I came from the Emerald Hills Cup. My friends are cheering for every racer.',
    path: '/audio/voice/thistle/thistle-visitor-a60924efd5f7.mp3',
  },
  {
    speakerId: 'character:luma',
    text: 'Lum… Luma!',
    path: '/audio/voice/luma/luma-choice-5256827b44e9.mp3',
  },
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
