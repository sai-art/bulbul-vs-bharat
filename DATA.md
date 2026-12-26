# Voices from open data

## SUBESCO, the human baseline in Bengali

| | |
| --- | --- |
| Dataset | SUST Bangla Emotional Speech Corpus (SUBESCO), version 1.1 |
| Authors | Sadia Sultana, M. Shahidur Rahman, M. Reza Selim, M. Zafar Iqbal |
| Source | https://doi.org/10.5281/zenodo.4526477 |
| Copy we read from | https://huggingface.co/datasets/sustcsenlp/bn_emotion_speech_corpus |
| Paper | https://doi.org/10.1371/journal.pone.0250173 |
| Licence | Creative Commons Attribution 4.0 International, https://creativecommons.org/licenses/by/4.0/ |
| Speakers | 20 professional theatre actors, 10 women and 10 men. The paper says they gave written consent for their voice data to be published |
| Feeling labels | The corpus's own. We did not add or change any |
| What we changed | Converted to 16 kHz mono where needed, trimmed silence, matched the peak loudness |

### How it is used

- 24 clips out of 7,000: three sentences, four feelings, one woman and one man each. Speakers rotate.
- The AI acts the same three sentences with the same feelings. A sentence is played only when both exist. This is our only **matched** comparison with actors.
- Clips are fetched once by `api/ready?baseline=1` and checked against the corpus's own label before they are saved. The list is in `lib/baseline.js`.
- The corpus puts each actor's first name in its file names. We leave the names out here. The row number and the code find the exact clip.

### Known limits

- The actors are from Bangladesh. The AI voice is Indian Bengali. Accent can hint at who is speaking.
- Studio acting is not everyday speech.
- The corpus has happiness, sadness, anger and fear, but not confusion.
- We wrote the sentences in Bangla script from the paper's transcription. A native speaker has not checked them yet.

### Clips

| Row in the Hugging Face copy | Corpus label, without the name | Speaker | Sentence | Feeling |
| --- | --- | --- | --- | --- |
| 260 | F_01 S_7 HAPPY take 1 | Woman 1 | 7 | happy |
| 3760 | M_01 S_7 HAPPY take 1 | Man 1 | 7 | happy |
| 620 | F_02 S_7 SAD take 1 | Woman 2 | 7 | sad |
| 4120 | M_02 S_7 SAD take 1 | Man 2 | 7 | sad |
| 945 | F_03 S_7 ANGRY take 1 | Woman 3 | 7 | angry |
| 4445 | M_03 S_7 ANGRY take 1 | Man 3 | 7 | angry |
| 1305 | F_04 S_7 FEAR take 1 | Woman 4 | 7 | fear |
| 4805 | M_04 S_7 FEAR take 1 | Man 4 | 7 | fear |
| 1695 | F_05 S_8 HAPPY take 1 | Woman 5 | 8 | happy |
| 5195 | M_05 S_8 HAPPY take 1 | Man 5 | 8 | happy |
| 2055 | F_06 S_8 SAD take 1 | Woman 6 | 8 | sad |
| 5555 | M_06 S_8 SAD take 1 | Man 6 | 8 | sad |
| 2380 | F_07 S_8 ANGRY take 1 | Woman 7 | 8 | angry |
| 5880 | M_07 S_8 ANGRY take 1 | Man 7 | 8 | angry |
| 2740 | F_08 S_8 FEAR take 1 | Woman 8 | 8 | fear |
| 6240 | M_08 S_8 FEAR take 1 | Man 8 | 8 | fear |
| 3130 | F_09 S_9 HAPPY take 1 | Woman 9 | 9 | happy |
| 6630 | M_09 S_9 HAPPY take 1 | Man 9 | 9 | happy |
| 3490 | F_10 S_9 SAD take 1 | Woman 10 | 9 | sad |
| 6990 | M_10 S_9 SAD take 1 | Man 10 | 9 | sad |
| 315 | F_01 S_9 ANGRY take 1 | Woman 1 | 9 | angry |
| 3815 | M_01 S_9 ANGRY take 1 | Man 1 | 9 | angry |
| 675 | F_02 S_9 FEAR take 1 | Woman 2 | 9 | fear |
| 4175 | M_02 S_9 FEAR take 1 | Man 2 | 9 | fear |

Sentences, in the paper's English: 7, "Questions cannot be asked now"; 8, "The dog is waiting outside the door"; 9, "She is getting married the day after".

## Clips used only for measuring

The voice check-up also measures sentence 7, take 1, from ten SUBESCO actors (women 1 to 5 and men 1 to 5) in four feelings: 40 clips. We keep their pitch, how far the pitch moves, and length. The audio is not stored or played.

## Recordings from players

Recorded in the game by people who confirmed they are 18 or older and agreed. They are not offered as a dataset, and players can delete them.
