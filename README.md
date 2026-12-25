# Bulbul vs Bharat

**Guess the feeling. Spot the AI.** A listening game that asks India whether an AI voice feels real.

AI voices are usually scored by machines: was the word right, was the clip loud enough, how fast was it. None of that says whether a listener felt anything. Bulbul vs Bharat asks people, in ten Indian languages and English, and has real people act the same lines so the AI is compared with human acting.

Built for the Sarvam Year-End Hackathon, December 2026, Beta Testers track.

**[Play it](https://bulbul-vs-bharat.vercel.app)** (free, no sign-up) or **[watch the demo](https://youtu.be/reAUWBGVyBI)**

[![The home page: a bulbul bird, five faces to tap, and the words Guess the feeling. Spot the AI.](public/demo/share.png)](https://bulbul-vs-bharat.vercel.app)

## Try it in one minute

1. Open https://bulbul-vs-bharat.vercel.app. It opens in your phone's language if the game has it, otherwise in English. **Change language** is at the top.
2. Tap the five faces. The AI says the same words in five feelings.
3. Tap **Play**. Hear a voice, pick the feeling, then say: real person or AI?
4. Tap **Record** to act a line yourself and send a friend the challenge link.

| Guess the feeling | See the answer | Act a line yourself |
| --- | --- | --- |
| <img src="public/demo/guess.png" width="230" alt="A hidden speaker and five faces to choose from"> | <img src="public/demo/reveal.png" width="230" alt="The answer: the feeling was angry and the speaker was AI"> | <img src="public/demo/act.png" width="230" alt="A line to say with a sad feeling, and a Start recording button"> |

## What it does

1. **Try.** On the home page, tap a face and hear the AI say the same words with that feeling.
2. **Play.** Hear a voice. Pick the feeling, then say who spoke: a real person or AI. One question at a time, in the player's own language.
3. **Rate.** Before the answer is shown, two quick taps: one rating (natural, clear, or well stressed, in rotation) and how sure the player is. Both can be skipped.
4. **Say what gave it away.** After an AI voice, players tick the reasons: robotic sound, feeling not convincing, odd pauses, odd pronunciation, stress on the wrong word, too perfect, or something else.
5. **Record.** Get a line and a feeling, record it, and send a friend a challenge link.
6. **Bharat Voice Report Card.** Guesses, correct answers, ratings, reasons and confidence, for each language and feeling. Counts always show. A percentage appears after 10 guesses, with its likely range.
7. **Rematch.** Where people win, Bulbul tries the feeling again in two other ways. Players decide which way works.
8. **Report and open data.** Sarvam 105B explains the results, and anyone can download every guess.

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
    G[Player guesses feeling and speaker, rates the voice, names what gave it away]
  end
  B --> D[(Voices and guesses)]
  O[SUBESCO actors, CC BY 4.0] --> D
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

## Where the test stands

We started collecting guesses on 25 December 2026. There is no finding yet: a feeling shows a result only after 10 guesses. The [open data](https://bulbul-vs-bharat.vercel.app/api/data) always has the current count.

## A matched human baseline

In Bengali, players also hear professional actors from [SUBESCO](https://doi.org/10.5281/zenodo.4526477), an open Bangla emotional speech corpus (CC BY 4.0). We use 24 clips: three sentences, four feelings, one woman and one man each. The AI acts the same sentences, and a sentence is played only when both versions exist, so the words never give the speaker away. These results have their own table, apart from everything else. Sources, clip ids, changes and limits are in [DATA.md](DATA.md).

## Limits

- This is a public game, not a controlled study. Players choose to take part.
- Room noise can hint that a clip is human. That affects "who spoke" more than the feeling.
- The lines are neutral on purpose. An expressive voice does better when the words fit the feeling, so this is a hard test for Bulbul, and the same hard test for people.
- The Bengali actors are from Bangladesh and the AI voice is Indian Bengali, so accent can hint at who is speaking. The corpus has no "confused" clips.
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

Human baseline: SUBESCO by Sadia Sultana, M. Shahidur Rahman, M. Reza Selim and M. Zafar Iqbal, CC BY 4.0. Code written with AI assistance (Claude). Typeface: Anek by Ek Type, SIL Open Font License.
