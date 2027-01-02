# WINNER! — two prospective one-word voice auditions

These two original retakes respond to David's feedback on the existing one-second announcer. **Audition only; no runtime binding changes.** The current selected recording and original eight remain untouched. Both requests were exactly `WINNER!` with no speech tags, added words or additional punctuation. Distinct licensed stock identities, separate energetic delivery settings and brief arena processing. No voice imitation or music.

| Take | Intended tone | Duration | LUFS | dBTP |
| --- | --- | ---: | ---: | ---: |
| [A — Stadium](audio/race-announcer-winner-stadium-a-20270102.mp3) | Resonant, assertive, broader stadium reflection | 0.960s | -20.21 | -3.56 |
| [B — Ringside](audio/race-announcer-winner-ringside-b-20270102.mp3) | Brighter, faster energetic read, cleaner ring-side punch | 0.864s | -19.47 | -6.85 |

[Guarded generation workflow 53337853712](https://github.com/tametheboardgame/unicorn-valley/actions/runs/53337853712) made exactly two requests within the included-credit reservation 200 plus 2,900 safety buffer; both masters and dry originals recovered from encrypted artifact with independent SHA verification. This is technical qualification only. Subjective enthusiasm and exact intelligibility should be decided by David's listening preference; no further requests are authorised in this correction. A separate fully local Whisper `tiny.en` test recognized exactly one word in each of the two dry and two processed recordings: Winner. The processed B transcript was punctuated Winner! No extra speech was detected; per-word confidence 0.41–0.53, so this is supporting evidence, not certainty or a substitute for the user's listening.

No code changes, no catalogue change, no production/preview release and no Nova substitution. Choose A or B before changing the runtime binding.

## Exact generated metadata
```json
{
  "selected_actors": {
    "winner-a": {
      "fingerprint": "284a555efc11ca5f2159c90be4465943f5408fa37d4548189b0f357c7f9edb62",
      "stock_name": "Roger - Laid-Back, Casual, Resonant",
      "settings": {
        "stability": 0.25,
        "similarity_boost": 0.71,
        "style": 0.91,
        "use_speaker_boost": true,
        "speed": 0.98
      },
      "model": "eleven_multilingual_v2",
      "mastering": "highpass=f=80,equalizer=f=2100:t=q:w=1.2:g=1.5,acompressor=threshold=0.18:ratio=2.6:attack=5:release=90:makeup=1.1,aecho=0.92:0.95:80|145:0.17|0.08"
    },
    "winner-b": {
      "fingerprint": "1ab4aa5359f4438b53724c8a48e7154306b74432929bdb7d57f6242956d05e3c",
      "stock_name": "Liam - Energetic, Social Media Creator",
      "settings": {
        "stability": 0.18,
        "similarity_boost": 0.66,
        "style": 0.77,
        "use_speaker_boost": true,
        "speed": 1.01
      },
      "model": "eleven_multilingual_v2",
      "mastering": "highpass=f=90,equalizer=f=2500:t=q:w=1.2:g=2,acompressor=threshold=0.17:ratio=3:attack=4:release=85:makeup=1.2,aecho=0.95:0.95:48|95:0.12|0.06"
    }
  },
  "rendered": [
    {
      "speaker": "winner-a",
      "name": "race-announcer-winner-stadium-a-20270102.mp3",
      "spoken": "WINNER!",
      "seconds": 0.96,
      "lufs": -20.21,
      "dbtp": -3.56,
      "bytes": 11853,
      "sha256": "2534e133c40a07b19ab21ecfe2968b28e69800ade921bacdef095d1f3e9ea138",
      "original_sha256": "f50ffba153dc70fd7f3e3fca56513ea490873083fad1465bcd8fbded0090e7a9",
      "provider_cost": 3,
      "local_mastering_adjustment": null
    },
    {
      "speaker": "winner-b",
      "name": "race-announcer-winner-ringside-b-20270102.mp3",
      "spoken": "WINNER!",
      "seconds": 0.864,
      "lufs": -19.47,
      "dbtp": -6.85,
      "bytes": 10701,
      "sha256": "17eab79e1ab9c95b6b4715d92d885add2695e0d90983d334e08974ab8c4dc334",
      "original_sha256": "27f552ee4c4c4b4db973af37604f3be52bc575446337376b307c71f2b880a849",
      "provider_cost": 3,
      "local_mastering_adjustment": null
    }
  ]
}
```

## Local-only intelligibility verification

Model `faster-whisper` / `tiny.en`, CPU int8, language English, beam size 5, no prompt, no VAD truncation, FFmpeg decoded mono 16kHz PCM. Model weights downloaded locally; no audition audio sent to any provider. Both dry and both mastered sources verified SHA-256, recognized as one word. The exact raw output follows:

```json
[
  {
    "file": "race-announcer-winner-ringside-b-20270102.mp3",
    "segments": [
      {
        "text": "Winner!",
        "start": 0,
        "end": 0.32,
        "avg_logprob": -0.818,
        "no_speech_prob": 0.071,
        "words": [
          {
            "word": "Winner!",
            "start": 0,
            "end": 0.32,
            "probability": 0.412
          }
        ]
      }
    ]
  },
  {
    "file": "race-announcer-winner-stadium-a-20270102.mp3",
    "segments": [
      {
        "text": "Winner.",
        "start": 0,
        "end": 0.26,
        "avg_logprob": -0.776,
        "no_speech_prob": 0.108,
        "words": [
          {
            "word": "Winner.",
            "start": 0,
            "end": 0.26,
            "probability": 0.527
          }
        ]
      }
    ]
  },
  {
    "file": "raw-race-announcer-winner-ringside-b-20270102.mp3",
    "segments": [
      {
        "text": "Winner.",
        "start": 0,
        "end": 0.3,
        "avg_logprob": -0.824,
        "no_speech_prob": 0.068,
        "words": [
          {
            "word": "Winner.",
            "start": 0,
            "end": 0.3,
            "probability": 0.461
          }
        ]
      }
    ]
  },
  {
    "file": "raw-race-announcer-winner-stadium-a-20270102.mp3",
    "segments": [
      {
        "text": "Winner.",
        "start": 0,
        "end": 0.22,
        "avg_logprob": -0.82,
        "no_speech_prob": 0.068,
        "words": [
          {
            "word": "Winner.",
            "start": 0,
            "end": 0.22,
            "probability": 0.431
          }
        ]
      }
    ]
  }
]
```
