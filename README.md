# Bulbul vs Bharat

**Guess the feeling. Spot the AI.** A listening game that asks India whether an AI voice feels real.

AI voices are usually scored by machines: was the word right, was the clip loud enough, how fast was it. None of that says whether a listener felt anything. Bulbul vs Bharat asks people, in ten Indian languages and English, and has real people act the same lines so the AI is compared with human acting.

Built for the Sarvam Year-End Hackathon, December 2026, Beta Testers track.

**Play it:** https://bulbul-vs-bharat.vercel.app

**Demo video:** coming soon.

## What it does

1. **Try.** On the home page, tap a face and hear the AI say the same words with that feeling.
2. **Play.** Hear a voice. Pick the feeling, then say who spoke: a real person or AI. One question at a time, in the player's own language.
3. **Record.** Get a line and a feeling, record it, and send a friend a challenge link.
4. **Results.** See the gap between people and the AI for each feeling and language.
5. **Rematch.** Where people win, Bulbul tries the feeling again in two other ways. Players decide which way works.
6. **Report and open data.** Sarvam 105B explains the results, and anyone can download every guess.

## How Sarvam is used

| Product | Its job here | Code | Without it |
| --- | --- | --- | --- |
| Sarvam's latest TTS model | Plays Bulbul: acts each line in five feelings, and again in rematches | `perform` | No AI player |
| Saaras v4 | Hears what a player recorded | `hear` | Anyone could publish any audio |
| Sarvam Prism | Checks that the right line was said, and rejects lines whose words give the feeling away | `saidTheLine`, `wordsGiveAway` | We would measure the words, not the voice |
| Sarvam Translate | Writes the "How it works" page in ten languages, and turns each line back into English as a check | `translate` | We could not check lines we do not read |
| Sarvam 105B | Explains the results using only numbers we counted | `writeReport` | Results would be charts alone |

Every call goes through one file, [`lib/sarvam.js`](lib/sarvam.js). The TTS model id is a private setting and is not in this repo.

## How it fits together

```mermaid
flowchart LR
  subgraph Setup
    L[Neutral line] --> P1[Prism: do the words give the feeling away?]
    L --> T[Translate: back to English as a check]
    P1 -->|neutral| B[Latest TTS model: five feelings]
  end
  subgraph Game
    R[Player records the line] --> S[Saaras: what was said?] --> P2[Prism: is it the right line?]
    G[Player guesses feeling and speaker]
  end
  B --> D[(Voices and guesses)]
  P2 -->|yes| D
  D --> G --> D
  D --> M[Results: people and AI, by feeling and language] --> W[Sarvam 105B: written report]
  M -->|AI is behind| RM[Rematch: two new versions] --> D
```

## Languages

The whole game, not only the voice, changes with the language. A language opens once it has a voice for every feeling. The game is built for Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia and English, plus Telugu + English and Hindi + English. The four base lines mean the same thing in every language, so results can be compared.

## Keeping the test fair

- Feeling and speaker are drawn at random. The answer stays on the server until the player has guessed.
- Human and AI clips get the same sample rate, trimming and peak level.
- One guess per player per clip.
- No percentage appears below 10 guesses. No winner is named while the 95% ranges overlap.
- A report that contains a number we did not count is thrown away.

## Limits

- This is a public game, not a controlled study. Players choose to take part.
- Room noise can hint that a clip is human. That affects "who spoke" more than the feeling.
- The lines are neutral on purpose. An expressive voice does better when the words fit the feeling, so this is a hard test for Bulbul, and the same hard test for people.
- One Bulbul voice per language so far, so a result may describe that voice and not the whole model.
- The game's wording was written with AI help. Lines and wording still need a check by native speakers in most languages.

## Privacy

Players confirm that they are 18 or older and agree before sending a recording. Recordings are stored without names, sent to Sarvam to check the words, and can be deleted by the person who made them. A scrambled network address is kept for one hour to stop abuse.

## Run your own

1. Import this repo in Vercel. There is no build step.
2. Under Settings, Environment Variables, add `SARVAM_API_KEY`, `TTS_MODEL` and `ADMIN_CODE` (at least 10 characters, made up by you).
3. Under Storage, add Upstash Redis and connect it to the project. Redeploy.
4. Open `/setup.html`, enter the admin code, test one line, then prepare the languages.

`npm test` needs only Node 20 or newer. It uses a stand-in for Sarvam, so it costs nothing. `MOCK=1 npm run dev` runs the whole site with the same stand-in.

## Credits

Code written with AI assistance (Claude). Typeface: Anek by Ek Type, SIL Open Font License.
