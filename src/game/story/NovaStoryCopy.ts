/** Authored Nova handoff and route lines; keep fixed text stable for voice binding. */
export const NOVA_STORY_COPY = {
  picnicPrompt:
    'What a lovely picnic! Fancy learning to race? Shall we meet at Rainbow Run Race Hub?',
  picnicYes:
    'Brilliant! I’ll head to the race hub. Follow whenever you’re ready, and I’ll teach you there.',
  picnicNo: 'No rush. Let’s enjoy the picnic a bit longer. Just ask me when you’re ready.',
  picnicHostHint:
    'Nova is enjoying a picnic on Picnic Hill in Rainbow Meadow. Ask her to meet you here for your first run.',
  cottageHostHint:
    'Nova is visiting your Moonflower Cottage. Go and say hello, and she’ll come back to the race hub afterwards.',
  sunriseComplete:
    'You finished Sunrise Sprint! Crystal Cascade is open at Crystal Cup Raceway in Crystal Brook. Or stay and try the other Meadow races.',
  clover: [
    'Ah, Clover’s map! A race with no finish line sounds lovely. Start with the flag beside Rainbow Pond, then head to Picnic Hill and Windmill Lookout.',
    'Find the first untimed flag beside Rainbow Pond. Take your time!',
    'The next flag is on Picnic Hill, near our picnic spot.',
    'The last flag is beneath Windmill Lookout. Come and tell me what you noticed afterwards.',
    'You followed the whole route, just for fun! Here’s a Friendship Route Pennant from Clover and me. I hope you noticed something wonderful.',
  ],
} as const;
