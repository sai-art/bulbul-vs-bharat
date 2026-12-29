# What we found in Sarvam's products

Feedback from building [Bulbul vs Bharat](https://bulbul-vs-bharat.vercel.app) for the Beta Testers track. Read on 28 December 2026, about 12:20 AM. Player numbers change, and the [Results page](https://bulbul-vs-bharat.vercel.app/#results) and [open data](https://bulbul-vs-bharat.vercel.app/api/data) always have the current ones.

## Issues

### 1. Sad and scared are hard to hear (latest TTS model)

Players hear one line and name the feeling. The words never give it away. A lucky guess is right 1 time in 5.

| Feeling asked for | Named right | Most common wrong answer |
| --- | --- | --- |
| Angry | 14 of 30 | Confused (7) |
| Happy | 10 of 22 | Confused (6) |
| Confused | 7 of 22 | Happy and scared (5 each) |
| Scared | 8 of 32 | Confused (12) |
| Sad | 7 of 31 | Happy (8) |

All AI voices together: 46 of 137, or 34% (95% range 26% to 42%).

**What helped.** In a separate blind test, people picked the best of three takes. Adding a new speed and pitch beat the feeling tag alone for the two weak feelings:

| Feeling | Words only | Tag only | Tag with speed and pitch | None |
| --- | --- | --- | --- | --- |
| Sad | 3 | 3 | **15** | 1 |
| Scared | 2 | 2 | **17** | 1 |
| Happy | 4 | **14** | 4 | 0 |
| Angry | 0 | **18** | 4 | 0 |

**Suggestion:** make the sad and fear tags change speed and pitch more by themselves. The settings we used are in [`lib/config.js`](lib/config.js).

### 2. A casual question changes its meaning (Mayura)

First request: `mayura:v1`, `source_language_code: auto`, `mode: modern-colloquial`. See Limits for the second try.

| Typed | To | Result | Problem |
| --- | --- | --- | --- |
| tu kahan hai yaar | Telugu | ఏరా, ఎక్కడికి వెళ్తున్నావు? | Asks "where are you **going**?" The line asks "where **are** you?" |
| nuvvu ekkada unnav ra | Hindi | आप कहाँ stay कर रहे हैं? | Asks where someone is staying, and turns a very casual line polite |

### 3. "My phone died" becomes a real death in Telugu (Mayura)

"My phone died" gave "నా phone చనిపోయింది" in both of our tries. That verb is for living things. "The battery died" is right ("Battery అయిపోయింది"), and Hindi is right too ("मेरा phone dead हो गया").

### 4. Close family and friends become formal (Mayura)

In 5 of 7 casual lines, the informal "you" turned into the polite one. For example, "nuvvante naaku chala ishtam" to Hindi gave "मैं आपको बहुत पसंद करती हूँ।"

**Suggestion:** keep the level of respect of the original line, or add a setting for it. This matters for love, family and friends.

### 5. Quick calls sometimes never answer

On 26 December, some short Prism and chat requests got no reply until our time limit. A second try was usually answered at once, so we now try again automatically. We did not keep a count.

### 6. Different rules for each product

- **Odia** is `od-IN` for text to speech and translation, but `or-IN` for Dictate and Dubbing.
- **The key** goes in three different headers: `api-subscription-key` for the main APIs, `Authorization: Bearer` for Managed Agents and `X-API-Key` for Voice Agents.

**Suggestion:** accept both Odia codes and one header everywhere.

### 7. Kannada prices lose the "50" (latest TTS model)

Added on 28 December, about 1 PM. Sarvam Dictate wrote down each take. No person has checked these by ear yet.

| Text | Heard | Takes |
| --- | --- | --- |
| ಒಟ್ಟು ₹750 ಆಯಿತು. | 700 | 3 of 3 |
| ಒಟ್ಟು ₹1,25,750 ಆಯಿತು. | 1,25,700 | 4 of 4 |
| The same big amount written in words | 1,25,750, right | 3 of 3 |

The amount in words is right, so the number reading is the likely cause. The other ten languages read ₹1,25,750 correctly. We tried one Kannada voice, `suchitra_kn_narration`. [Hear it](https://bulbul-vs-bharat.vercel.app/#say=WyLgspLgsp_gs43gsp_gs4Eg4oK5NzUwIOCyhuCyr-Cyv-CypOCzgS4iLCJrbiIsImhhcHB5Il0).

### 8. The speed changes from take to take (latest TTS model)

The same line, voice and tag gave different lengths. "Okay, we will talk tomorrow." lasted 1.55 to 2.29 seconds over 7 takes. **Suggestion:** a setting that keeps the speed steady.

## What works well

- **Words survive the acting.** 230 of 232 AI clips kept their sentence, checked by Saaras and Prism.
- **Prism understands tone.** It read "Oh great, the train is late again" as angry, not happy.
- **Prism noticed danger.** It marked "Someone is following me" as a possible emergency.
- **Romanised typing works.** "naaku bhayam ga undi" became "I am scared." in English.

## Mixed lines can lose words

A player typed a line in Telugu mixed with English and got a shorter line back. When a line was already in the chosen language, asking for a translation could drop some of its words. Our game no longer sends such lines to the translator. Lines typed in English letters go to `/transliterate` instead. **Suggestion:** return a mixed line unchanged when it is already in the target language, or give a flag that says how much was kept.

## A reply that never ends

In our game Roast the Bot, Sarvam 105B had to return JSON with an integer that it worked out itself ("start at 100, go down by 20 to 35"). On the live site, 7 of 11 messages gave no usable JSON after two tries each. Another game with the same shape and a simpler rule answered 5 of 5. We think that the sums are the cause, but we did not see the raw replies. We replaced the number with one word from a fixed list and do the arithmetic ourselves. **Suggestion:** a warning in the docs about arithmetic inside structured output, and a clear finish reason when the reply is cut off.

## Limits

- Nearly all guesses and picks are in English. One voice was tested for each language.
- The translation issues come from 30 lines typed into our live game once, except "My phone died", which we tried twice. They are examples, not an error rate.
- If a translation stays in English letters, our game asks once more in formal mode with `en-IN` as the source. We did not record which try gave each line above, so please repeat them directly on the API.
