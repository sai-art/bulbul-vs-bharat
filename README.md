# Bulbul vs Bharat

**Hear the voice. Guess the feeling.** A free listening game for India. The words stay the same, and only the feeling in the voice changes. Then the players teach the AI: people hear an AI voice say one line three ways and pick the one that feels right. Their picks become an open recipe book for how AI should sound happy, sad, angry, scared or confused in 10 Indian languages and English.

AI voices are usually scored by machines: was the word right, was the clip loud enough, how fast was it. None of that says whether a listener felt anything. Bulbul vs Bharat asks people, and then uses their answer: when enough people agree on a recipe, the voice agents on this site start to speak that way.

Built for the Sarvam Year-End Hackathon, December 2026, Beta Testers track.

**[Play it](https://bulbul-vs-bharat.vercel.app)** (free, no sign-up) or **[watch the demo](https://youtu.be/ChkJDyl65ws)**

**The story so far, in posts:** LinkedIn: [the first day](https://www.linkedin.com/feed/update/urn:li:activity:7542191084798496768/) and [the 3D race](https://www.linkedin.com/posts/hrharipavan_sarvamyearendhackathon-share-7543220197982093312-l9JV/). X: [joining the hackathon](https://x.com/SaiPava44291119/status/2136358288199737449), [four games without coding knowledge](https://x.com/SaiPava44291119/status/2137047905093746729) and [five days, one idea](https://x.com/SaiPava44291119/status/2137753135628316829).

[![The first screen: a 3D bulbul bird, the question Which feeling do you hear, three faces to tap, and the games.](public/demo/share.png)](https://bulbul-vs-bharat.vercel.app)

## Try it in one minute

1. Open https://bulbul-vs-bharat.vercel.app. It opens in your phone's language if the game has it, otherwise in English. **Change language** is at the top.
2. Tap **Tap to listen** and pick a face. Three voices, the same words, about twenty seconds.
3. Tap **Teach the bulbul**. Hear three voices, pick the one that fits the feeling, and see what other people picked. Five feelings, about two minutes.
4. Tap **Play** and open **[Mango Heist](https://bulbul-vs-bharat.vercel.app/#play=heist)**. Run while the gardener sounds happy. Stop when his voice turns angry. **Guess the feeling** is on the same page.
5. Open the **[Acting Battle](https://bulbul-vs-bharat.vercel.app/#battle)**: say one line happy, then sad, and see whose voice moves more, yours or the AI's.
6. Open the **[Feeling Coach](https://bulbul-vs-bharat.vercel.app/#coach)**: type any line, hear it three ways without labels, and pick the best.
7. Open the **[Agent Team](https://bulbul-vs-bharat.vercel.app/#team)** and give it a party to plan.
8. Open **[Say it with feeling](https://bulbul-vs-bharat.vercel.app/#say)**. Type "I love you", pick a language, and hear it.
9. Tap **Agents**, talk to one, and say if its voice suits the job. Give the Cook a photo of a recipe and ask about it.

| Guess the feeling | See the answer | Act a line yourself |
| --- | --- | --- |
| <img src="public/demo/guess.png" width="230" alt="A hidden speaker and five faces to choose from"> | <img src="public/demo/reveal.png" width="230" alt="The answer: the feeling was angry and the speaker was AI"> | <img src="public/demo/act.png" width="230" alt="A line to say with a sad feeling, and a Start recording button"> |

## Bulbul Live: create a quiz for a room full of people

Create a quiz, show it on a big screen, and everyone answers on their own phone. People join with a QR code or a six-letter code. No sign-up.

- **Eight kinds of question:** one right answer, true or false, hear the feeling, guess the number, poll, rating, word cloud, and open questions where everyone can vote for the answers they like.
- **Bulbul reads the questions aloud**, in the language of the quiz.
- **AI draft.** Give a topic or paste notes, and pick an age group or a team at work. **Sarvam 105B** writes five questions. A second model from **Token Factory** checks the marked answers and flags the ones it doubts. The host reads and edits everything before anyone else sees it.
- **Research quiz.** Give a topic and an agent on Sarvam **Managed Agents** (Cowork) reads the web first. Every question comes with the page it was taken from. Our server compares that address with the pages the agent really opened in its search, and flags a question whose page is not among them. The conversation is deleted as soon as the questions are read. On the live site, one run in English took 13 seconds after the agent was ready and one in Telugu took 24 seconds. Limits: 6 an hour for each address and 25 a day for everyone.
- **Prism** checks names, words and open answers before they appear on the big screen. The host can remove any of them.
- **The server keeps the answers, the clock and the points.** A phone gets the right answer only after the host closes the question.
- **Ready-made sets:** hear the feeling, New Year party, Know India, warm-up, Bluff Master, and after a training.
- Results can be downloaded as a table. A quiz, its names and its answers are deleted after a day.
- One quiz holds up to 50 people. We tested this with 50 simulated phones, not yet with 50 real people.

## Nine quick games

These open at once and need no 3D, so they also run on older phones.

- **Odd One Out:** a few birds speak. All but one have the same feeling. Find the different one.
- **Feeling Pairs:** a memory game for the ears. Find two voices with the same feeling, whatever they say.
- **Tongue Twister:** Bulbul says it, then you say it fast. **Saaras** writes down what it heard and the server compares every letter. The recording is not stored.
- **Treasure Hunt:** dig on an island. Only the feeling in the voice tells how close the treasure is.
- **Reflex Raja:** tap only when you hear the feeling in the rule. The rule changes, and the screen tries to trick you.
- **Typing Terror:** type a funny line that Bulbul says, before the clock runs out.
- **What Made That Sound?** Twenty everyday sounds. Eight are free recordings, and twelve are made by our own code.
- **Bluff Master:** Bulbul says three things with the same voice. One is a bluff.
- **Roast the Bot:** five friendly roasts against a boastful bot, played by **Sarvam 105B** and voiced by **Sarvam's latest TTS model**. The jokes are about the bot only.

If Sarvam 105B does not answer, or its answer cannot be read, a second model from Token Factory answers, so an agent does not go silent.

A score can be shared as a picture that is drawn on the phone. Every game gets harder in levels. Three small challenges change each day, and a rank from Little chick to Raja grows with play. Both stay on the phone. A name or nickname is needed before the first game, and one tap on the dice picks one.

## Changed after people played it

- **One voice at a time.** Games never layer voices, a second open tab goes quiet when this one speaks, and any voice can be skipped with one tap.
- **Fair clocks.** In the Daily Challenge, Blindfold, Auto Rush, Kite Fight, Gully Cricket and the race, the time to answer starts when the voice has finished.
- **Points for listening.** In the race, place and time count only as far as the player heard the voices right. A race without touching anything gives 0.
- **Scores that compare.** Who Took the Laddu, Feeling Echo and Blindfold now use the same scale as the other games.
- **Less guessing about the rules.** The meaning of each feeling stays on the screen while you play, and the Daily Challenge lets you hear the five feelings first.
- **Someone else's turn?** Tap the name on the first screen: change the name or the language, or start as a new player.

## Install it like an app

On Android and on computers, the first screen shows an **Install the app** button when the browser offers it. On an iPhone, tap Share and then Add to Home Screen. The whole app is about 3 MB.

## Kids Zone

Learning games for ages 3–5, 6–8, 9–12 and 13–17: counting, money, number patterns, letters, picture words, words in a second language, and feelings. There are also listen-and-repeat words and two short stories with choices, in English, Hindi and Telugu. There is no microphone, chat, typing or sign-up, and no child's answer is sent or saved. The voices are fixed lines, made once and shared by everybody.

## Take a Break

One or two quiet minutes for grown-ups and teams: slow breathing, and three short thoughts before a meeting, after a hard call, to get focus back, or at the end of the day. It runs on the phone alone. Nothing is saved or shown to an employer. It is not medical help, and the page gives the free Tele-MANAS number.

## Say it with feeling

**Say exactly this** speaks your line as you typed it and changes no word. **Say it in another language** shows the translation first, so you can change it before Bulbul says it. **Prism** checks the line and picks the feeling that fits, **Mayura** translates, and **Sarvam's latest TTS model** speaks. The typed line is not stored.

## Teach the Bulbul

Finding out that a voice is weak is only half of the work. This part finds the fix, and people choose it.

1. The bulbul says one line three ways: **only the words**, **the feeling asked for**, and **the feeling with a new speed and pitch**.
2. The visitor hears all three without names, in random order, and picks the one that fits the feeling, or **None of them**. "None" is a real answer: it shows where no setting works yet.
3. Only then do the names appear, with what other people picked.
4. **A recipe is named only when it is earned:** at least 10 picks in that language, ahead of every other answer, and with a likely range above a lucky one in three.
5. **Then it is used.** The voice agents on this site speak that feeling with the winning recipe.

- [`lib/teach.js`](lib/teach.js) holds the lessons, the blind order and the rule for a winner. Which voice is which stays on the server until the pick. One pick counts for each visitor and feeling.
- **Saaras** and **Prism** check that every word survived. If words were lost, the page says so.
- The recipe book is [open data](https://bulbul-vs-bharat.vercel.app/api/data?recipes=1), with the settings of every winner.
- Links open in a language: `/#teach=te`, `/#teach=hi`.

**Limits.** One line and one AI voice for each language, so a recipe is a lead and not a law. Visitors choose to take part, and a visitor is recognised only by a random number kept in the browser.

## Save Midnight: a story you talk your way through

It is 31 December, 11:48 PM, and the village clock has stopped. Three people can help, but none of them wants to: an angry auto driver, a little bird who is scared of the dark, and an old watchmaker who thinks nobody needs her. There are no buttons with answers. You type or speak **your own words, in your own language**, and every message takes one minute.

- **Sarvam 105B** plays each person, reacts to what you really said, and judges how well it touched them. It picks one word (cruel, weak, okay, good, great) and our server turns the word into trust, so nobody can ask for points.
- **Saaras** or **Dictate** hears you when you speak. **Bulbul** gives every person a voice, which changes from angry to happy as you win them over.
- At midnight Sarvam 105B tells **your** story, made from your own messages, and Bulbul reads it out.
- It has a 3D night village and a drawn version for devices without 3D. The story is the same.

## Games you play by ear

Eleven small 3D games in which **the feeling in the AI voice is the only clue**. Reading the words does not help.

| Game | What you do | |
| --- | --- | --- |
| **[Bulbul Grand Prix](https://bulbul-vs-bharat.vercel.app/#play=prix)** | Race an auto through a town. Smoke hides the road and the bird on your roof tells you what is behind it. Happy: boost. Angry: brake. Scared: change lane. Confused: touch nothing. Alone, against a friend's earlier race, or live. | <img src="public/games/prix.jpg" width="150" alt="Autos with birds on their roofs race around a village bend"> |
| **[Daily Challenge](https://bulbul-vs-bharat.vercel.app/#play=daily)** | Ten voices, seven seconds each, the same for everyone that day. Name the feeling. | <img src="public/games/daily.jpg" width="150" alt="A bulbul on a stage with coloured lamps"> |
| **[Mango Heist](https://bulbul-vs-bharat.vercel.app/#play=heist)** | Run while the gardener sounds happy. Freeze when he turns angry. When he sounds scared, his dog is loose: leave the middle path. Six places, three paths and five kinds of mission. | <img src="public/games/heist.jpg" width="150" alt="A bulbul runs up a garden path towards a mango tree while a gardener stands with his back turned"> |
| **[Auto Rush](https://bulbul-vs-bharat.vercel.app/#play=auto)** | Two birds on the roof each watch one side of the road. A happy voice means that side is clear, a scared one means it is blocked. | <img src="public/games/auto.jpg" width="150" alt="A green and yellow auto on a dusty street with two birds on its roof"> |
| **[Gully Cricket](https://bulbul-vs-bharat.vercel.app/#play=cricket)** | Before each ball the bowler speaks. Angry is fast, happy is medium, sad is slow. | <img src="public/games/cricket.jpg" width="150" alt="A bulbul with a bat waits for a red ball in a narrow lane"> |
| **[Chai Stall](https://bulbul-vs-bharat.vercel.app/#play=chai)** | Everyone orders the same tea from behind a newspaper. Serve the angry ones first, before they leave. | <img src="public/games/chai.jpg" width="150" alt="Customers behind newspapers at a tea stall"> |
| **[Kite Fight](https://bulbul-vs-bharat.vercel.app/#play=kite)** | Clouds hide the rival kites. A happy voice says fly high, a scared one says fly low. | <img src="public/games/kite.jpg" width="150" alt="A red and yellow kite over the roofs of an old town"> |
| **[Who Took the Laddu?](https://bulbul-vs-bharat.vercel.app/#play=laddu)** | Every bird says the same sentence. One of them is scared. | <img src="public/games/laddu.jpg" width="150" alt="Three birds behind a plate of laddus. The one in front holds a laddu"> |
| **[Feeling Echo](https://bulbul-vs-bharat.vercel.app/#play=echo)** | Hear a row of feelings, then tap them in the same order. The row grows. | <img src="public/games/echo.jpg" width="150" alt="A bulbul on a round stage between coloured lamps"> |
| **[Cheer Up](https://bulbul-vs-bharat.vercel.app/#play=cheer)** | The bulbul sits in the rain with a small worry. Type or say five messages to make it smile. | <img src="public/games/cheer.jpg" width="150" alt="A bulbul on a park bench"> |
| **[Blindfold](https://bulbul-vs-bharat.vercel.app/#play=dark)** | Turn until the happy voice is loudest. Later an angry voice tries to trick you. | <img src="public/games/dark.jpg" width="150" alt="A bulbul found in a dark garden"> |

### Play against friends

- **Challenge a friend.** Every finished game (except the Daily Challenge) can become a five-letter code. Your friend gets the same voices and the same course, the first try of each player counts, and both see one winner. In the race, your earlier drive appears as a see-through auto.
- **Live rooms, in testing.** Two to four people open a room with a four-letter code and race at the same time. The free hosting has no open connections, so each phone sends its place about once a second to Upstash Redis and gets the others back, and the cars are moved on by their own speed in between. The server's clock decides the start. A car that claims to jump ahead is held back. Someone who loses the connection can come back in. Code: [`lib/room.js`](lib/room.js) and [`public/rooms.js`](public/rooms.js).
- **The other birds are labelled honestly.** When you race alone, the three other birds are driven by the computer. Only a live room has real people in it.
- **One voice at a time.** One sound manager, [`public/audio.js`](public/audio.js), plays every voice in the games. A new voice ends the old one, other sounds get quieter under it, and a voice comes back only after all the others of its kind were heard. Voices you heard lately are dealt last in the next game.

- **Players changed this version.** On 27 December the first players told us that lines repeated, that one screen had two rows of the same numbers, that the clock bar was a mystery, that voices overlapped in the cricket game, and that a score could not be shared early. Each language now has ten more sentences in several feelings, some in a second AI voice. The screens have labels, a pause button and a sound check before the first run, and one voice stops before the next one speaks.
- **The picks choose the voices.** The new sad and scared lines use a new speed and pitch, and the new happy and angry ones only ask for the feeling. For sad, scared and angry that is the style English players picked in Teach the Bulbul.
- **Cheer Up uses four Sarvam tools in one game.** Dictate writes down what you say, Prism checks it, Sarvam 105B plays the bulbul and decides its mood, and Sarvam's latest TTS model says the answer in that feeling.
- **They measure something.** Mango Heist counts the time from the first angry sound until the player stops. The results page shows the middle value of the good stops for a language after 10 times, and how many players were too late. It includes the time a finger needs to move, so it compares languages and voices, not reflexes. The Daily Challenge counts how often each feeling is named right in seven seconds, and what it is mistaken for.
- **They feed the recipe book.** A player who loses the last life can win one back, once in each run, by teaching the bulbul one feeling.
- **Scores are kept fair on the server.** Each run gives one score, and a score that is too high for the time played is refused. The daily board starts again at midnight in India. It is a board for fun: someone who changes the page's code can still cheat a little.
- **Language teams.** Every run adds points for the language it was played in.
- **A name before you play.** The start screen offers a nickname. It is optional, and **Prism** checks it before anyone sees it. The cup at the top opens [today's leaderboard](https://bulbul-vs-bharat.vercel.app/#leaders) for every game.
- **More feedback, more changes.** Later the same day people said that the first screen did not explain the game, and that the wish maker talked about the New Year when they typed "I love you". The first screen is now a game, and every agent answers the newest message first.
- Code: [`lib/arcade.js`](lib/arcade.js) for voices, scores and boards, [`public/games.js`](public/games.js) for the shell, [`public/world.js`](public/world.js) for the 3D world, and one `public/game-*.js` file for each game. The 3D models are drawn in code. The voices are the clue, so places and effects stay quiet while someone speaks. The sound is played with the Web Audio API, so its timing and direction are exact.
- Links open one game in one language: `/#play=cricket.hi`.

## What it does

1. **Try.** The first screen is already the game: three voices with the same words, three faces to choose from.
2. **Play.** Hear a voice. Pick the feeling, then say who spoke: a real person or AI. One question at a time, in the player's own language.
3. **Rate.** Before the answer is shown, two quick taps: one rating (natural, clear, or well stressed, in rotation) and how sure the player is. Both can be skipped.
4. **Say what gave it away.** After an AI voice, players tick the reasons: robotic sound, feeling not convincing, odd pauses, odd pronunciation, stress on the wrong word, too perfect, or something else.
5. **Record.** Get a line and a feeling, record it, and send a friend a challenge link.
6. **Bharat Voice Report Card.** Guesses, correct answers, ratings, reasons and confidence, for each language and feeling. Counts always show. A percentage appears after 10 guesses, with its likely range.
7. **Rematch.** Where people win, Bulbul tries the feeling again in two other ways. Players decide which way works.
8. **Voice check-up.** Tests every AI clip without players: are the words still right, and how far do pitch and speed move between feelings, next to trained actors.
9. **Report and open data.** Sarvam 105B explains the results, and anyone can download every guess.

## Acting Battle

Say one line happy, then sad. Harmonium keys light up to show how far your voice moved between the two, next to the AI on the same line and ten trained actors. Then send a friend the link: they get the same line and your score to beat.

- **Same ruler for everyone.** [`public/measure.js`](public/measure.js) runs on the phone for players and on the server for the AI and the actors. One key is one semitone.
- **Private by default.** The two recordings are measured on the phone. They are sent only if the player ticks both consent boxes and puts them in the game. Then they go through the same word check as every recording.
- **It counts movement, not talent.** The page says so. The score in a link comes from the player's phone, so it is a game between friends and never enters our results.
- The actors spoke Bengali, so for other languages their number is only a rough guide.

## Feeling Coach

Our check-up found *where* the AI voice acts too little. The Feeling Coach looks for *what to do about it*, and lets listeners decide.

1. A visitor types any line and picks a feeling. **Prism** turns away unsafe lines.
2. **Sarvam's latest TTS model** says it three ways: only the words, with the feeling asked for, and with the feeling plus a new speed and pitch.
3. The visitor hears all three without labels, in random order, and picks the one that fits.
4. Only then do the labels appear, with two checks: did every word survive (**Saaras** and **Prism**), and how far did the pitch move from the plain version.
5. The pick is counted once, by language and feeling, and shown on the Results page. The typed line is not stored.

## Agent Team

Give one task, such as "Plan my New Year's Eve party for 8 people at home", and several agents share it.

1. **Prism** checks the task. **Sarvam 105B** then chooses two to four agents that truly help and writes each one's part ([`lib/team.js`](lib/team.js)). Plain code removes repeats and agents that do not exist.
2. The agents answer in turn, and each one sees what the others said. The cook writes a shopping list, the calendar helper makes a real calendar event, the music teacher writes a tune, and the wish maker speaks the invitation.
3. Every part goes through the same safety checks as a normal chat, and is spoken in that agent's own voice.
4. The finished plan can be sent to friends as text.

## Call the bulbul

A live call in the browser, with no phone number, built on **Sarvam Voice Agents**. The bulbul has a hidden mood and never names it. The caller talks with it for up to two minutes, then taps the feeling they heard. This asks a different question from the listening game: can people feel an AI's mood in a real conversation? The words help here as well as the voice, so these guesses are counted separately and never mixed with the listening results. Five of our agents can also be called live.

- **How it connects.** [`lib/live.js`](lib/live.js) asks Sarvam for a single-use address and picks the mood. The browser then talks to Sarvam directly with Sarvam's own open source SDK. The API key never reaches the page.
- **Limits.** Two minutes a call, 4 calls an hour for each address, 28 calls a day for everyone (`DAILY_LIVE_CALLS`). For people of 18 or older.
- **Privacy.** We do not store the call. Sarvam's call service may keep a record of it, and the page says so before the call starts.
- The buttons appear only when `VOICE_AGENTS_KEY` is set.

## Agent Factory

<img src="public/demo/agents.png" width="720" alt="The Agent Factory: nine 3D bulbul birds dressed for their jobs, from guide to practice partner, and a card to make your own">

A voice can win a listening test and still be wrong for a job. So visitors can also put the voice to work, then answer one question: **does this voice suit this job?** The answers are in the Report Card.

| Agent | What it does besides talking |
| --- | --- |
| Wish maker | Writes a short wish, such as for New Year, that can be shared as a talking video |
| Guide | Explains the game and opens the right screen |
| Teacher | Explains one idea and sets a question to tap |
| Storyteller | Tells a new story in parts, and the listener chooses what happens next |
| Music teacher | Writes a short new tune, which the phone plays note by note |
| Health helper | General tips and a list of questions for the doctor. Never a diagnosis or a medicine |
| Calendar helper | Makes a calendar file from "Dentist tomorrow at 10" |
| Cook | One simple dish with a tick list |
| Practice partner | Plays an upset customer or a strict boss, and calms down if you handle it well |
| Your own | Give it a name, a job and a voice. It is saved only on your phone |

How one reply is made:

1. **Dictate** turns speech into finished text, without the "um"s. If it is down, **Saaras** takes over.
2. If the visitor took a photo of a page (homework, a recipe, an invitation), **Document AI** reads it. The photo is made small on the phone first and is not stored. The words are treated as material to read, never as instructions.
3. **Prism** sorts the message. An emergency, self-harm, a medicine question or an unsafe request gets a fixed notice with the right number to call, and goes no further.
4. **Sarvam 105B** writes a short reply, picks a feeling and fills in the extra (question, tune, list, date) in a fixed shape.
5. Plain code checks the extra. A wrong date or a broken quiz is dropped.
6. For agents that state facts (teacher, health, cook and your own), a second model from **Token Factory** checks the answer and the quiz. If it finds a problem, the reply is rewritten once. If it still objects, the quiz or list is dropped and the reply is not marked "Checked by a second AI".
7. **Sarvam's latest TTS model** says the reply with that feeling. The words appear first, because the voice can take a while.

Any reply can become a short, tall video of the 3D bulbul saying it, marked "AI voice". The video is made on the visitor's own phone. An agent that someone made can be shared as a link. The whole agent is inside the link, so nothing about it is stored.

Only a reply written by the server can be voiced, so the page cannot be used to voice other text. Messages are not stored. Replies are limited for each visitor and for each day, and the owner can pause all agents from the setup page.

## How Sarvam is used

| Product | Its job here | Code | Without it |
| --- | --- | --- | --- |
| Sarvam's latest TTS model | Plays Bulbul: acts each line in five feelings, and again in rematches. Speaks for the agents, is the clue in the eleven 3D games, and says a visitor's line three ways in the Feeling Coach | `perform`, `speakReply`, `coachTake` | No AI player |
| Saaras v4 | Hears what a player recorded, writes down every AI clip for the voice check-up, and checks that each dubbed guide is in the right language | `hear` | Anyone could publish any audio |
| Dictate | Turns speech to an agent into clean text | `dictate` | Agents would answer half-finished sentences |
| Cowork (Managed Agents) | Research quiz in Bulbul Live: an agent with web search reads about the host's topic and writes questions, each with the page it came from | `startResearch`, `lookResearch` in [`lib/research.js`](lib/research.js) | The quiz writer could use only what the model remembers, with no source to check |
| Voice Agents | Runs the live calls: listens, answers and speaks | `ticket` in [`lib/live.js`](lib/live.js), [`public/live.js`](public/live.js) | There would be no live call |
| Document AI | Reads a photo of a page, so an agent can answer from it | `readPage` | Visitors would have to type the page |
| Token Factory (`gemma4`) | A second, separate model checks facts and quizzes before they are shown | `secondCheck` | One model would mark its own work |
| Content Studio dubbing | One host voice explains the game in ten Indian languages. Recorded once, dubbed once, then kept | `startDub`, `dubResults` | New players who cannot read would get no help |
| Sarvam Prism | Checks that the right line was said, and rejects lines whose words give the feeling away. Checks every message to an agent and every nickname. Picks the feeling for a line you type | `saidTheLine`, `wordsGiveAway`, `guard`, `niceName`, `feelingOf` | We would measure the words, not the voice |
| Mayura | Carries a line you type into the language you choose, in everyday words | `carry` | You could hear only the language you type |
| Sarvam Translate | Writes the "How it works" page in ten languages, and turns each line back into English as a check | `translate` | We could not check lines we do not read |
| Sarvam 105B | Writes the agents' replies. Explains the results using only numbers we counted | `converse`, `writeReport` | No agents, and results would be charts alone |

Every call goes through one file, [`lib/sarvam.js`](lib/sarvam.js), except live calls, which use [`lib/live.js`](lib/live.js). The TTS model id is a private setting and is not in this repo.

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

## Built to grow

- **The games do not call AI while people play.** Every voice in the eleven 3D games except Cheer Up is made once, checked, and then served from the edge of the network, so one more player costs almost nothing.
- **Weak internet.** The site can be installed like an app. A service worker ([`public/sw.js`](public/sw.js)) keeps fonts, sounds, 3D code and voices that were already played on the phone. Pages always come fresh when there is a network. Recordings of people are never kept.
- **When the AI voice is not there.** If Sarvam refuses the latest TTS model, the app uses the public `bulbul:v4-flash` for live lines and tries the first one again after ten minutes. A request that was blocked or failed does not use up the day's free voices.
- **Slow phones** get lighter 3D first and flat drawings if that is still too slow.
- **Shared addresses.** Thousands of phones can share one address of a mobile company, so requests that cost no credits have a high limit. Requests that do cost credits also have a limit for the whole day.
- **What it would need for a hundred million people.** This version runs on free plans, which would stop long before that. It would need a paid database and hosting plan, voices as compressed audio files on a CDN, scores in one sorted set for each region, and a budget for the live voices. We have not load-tested it at that size.

## The owner's dashboard

`/admin.html` opens with the admin code. It shows people here now, visitors, new visitors, games started and finished, languages, hours, phones and laptops, shares, installs, today's best players and how much of the free day is used, and it can pause the agents. Visitors are counted with HyperLogLog, which gives a close estimate and keeps no list of people. Code: [`lib/metrics.js`](lib/metrics.js).

## Hear how to play

Not everyone reads comfortably, so the home page has a spoken guide. Sarvam's latest TTS model recorded it once in English, and Content Studio dubbed it with the same voice. A dub is used only if Saaras hears the right language in it. What Saaras heard in each one is [open to check](https://bulbul-vs-bharat.vercel.app/api/ready?guide=1). The steps are in [`lib/guide.js`](lib/guide.js).

## Languages

The whole game, not only the voice, changes with the language. A language opens once it has a voice for every feeling. The game is built for Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Gujarati, Punjabi, Odia and English, plus Telugu + English and Hindi + English. The four base lines mean the same thing in every language, so results can be compared.

## Keeping the test fair

- Feeling and speaker are drawn at random. The answer stays on the server until the player has guessed.
- Human and AI clips get the same sample rate, trimming and peak level.
- One guess per player per clip.
- No percentage appears below 10 guesses. No winner is named while the 95% ranges overlap.
- A report that contains a number we did not count is thrown away.

## What we found so far

Read on 26 December 2026. The [Results page](https://bulbul-vs-bharat.vercel.app) and the [open data](https://bulbul-vs-bharat.vercel.app/api/data) always have the current numbers.

| Question | Result | How we know |
| --- | --- | --- |
| Do the words survive the acting? | Yes. 230 of 232 AI clips kept their sentence, and no feeling did worse than 98% | Saaras wrote down each clip, Prism compared it with the line |
| Do listeners hear the right feeling? | Often not. 17 of 57 guesses were right. A lucky guess is 1 in 5 | Players, mostly in English. Early numbers |
| Does the voice change enough between feelings? | It depends on the language. From 4.1 semitones (Hindi + English) and 4.4 (Telugu) up to 17.5 (Tamil) | Pitch measured by our own code |
| How does that compare with people? | In Bengali the AI moves its pitch by 12.4 semitones between four feelings. Ten trained actors average 7.8 | SUBESCO actors, each compared with themselves |

**What it suggests for Sarvam:** the words are not the problem, the feeling is. The Telugu and mixed Hindi voices may need bolder acting, and the Tamil and Bengali voices may be overdoing it. This is a lead to test with listeners, not a conclusion.

**Bugs and suggestions for Sarvam:** the issues we met in the voice, translation and API rules, with examples to repeat, are in [SARVAM-FEEDBACK.md](SARVAM-FEEDBACK.md).

**What it does not show:** one voice was tested for each language, so a result may describe that voice. More movement is not always better. Actors said one sentence and the AI said three.

To check the pitch code, we measured 20 clips again with a second method (YIN). The Tamil, Bengali and English ranges for that line came out at 17.5, 12.5 and 3.7 semitones. The code is [`lib/checkup.js`](lib/checkup.js), and it runs on known tones in the tests.

## A matched human baseline

In Bengali, players also hear professional actors from [SUBESCO](https://doi.org/10.5281/zenodo.4526477), an open Bangla emotional speech corpus (CC BY 4.0). We use 24 clips: three sentences, four feelings, one woman and one man each. The AI acts the same sentences, and a sentence is played only when both versions exist, so the words never give the speaker away. These results have their own table, apart from everything else. Sources, clip ids, changes and limits are in [DATA.md](DATA.md).

## Limits

- Agents can be wrong, and so can the second check. Page photos work best with clear print. The health helper is not medical advice. Safety sorting by a model can miss things.
- "Suits the job" is an opinion after one or more replies, from people who chose to try that agent.
- This is a public game, not a controlled study. Players choose to take part.
- Room noise can hint that a clip is human. That affects "who spoke" more than the feeling.
- The lines are neutral on purpose. An expressive voice does better when the words fit the feeling, so this is a hard test for Bulbul, and the same hard test for people.
- The Bengali actors are from Bangladesh and the AI voice is Indian Bengali, so accent can hint at who is speaking. The corpus has no "confused" clips.
- One Bulbul voice per language so far, so a result may describe that voice and not the whole model.
- The game's wording was written with AI help. Lines and wording still need a check by native speakers in most languages.

## Privacy

The Kids Zone and Take a Break send nothing about the person: a request holds only a language and the name of a fixed line. A live quiz keeps the names and answers for one day.

We count visits, languages, games and shares. Visitors are counted with a method that keeps no list of them. A nickname on the daily scoreboard is optional and is deleted after a week. The board is kept for two days. The scoreboard stores a scrambled form of the visitor's random number, not the number itself. Players confirm that they are 18 or older and agree before sending a recording. Recordings are stored without names, sent to Sarvam to check the words, and can be deleted by the person who made them. What visitors say or photograph for an agent goes to Sarvam for an answer and is not stored by us. A scrambled network address is kept for one hour to stop abuse.

## Run your own

1. Import this repo in Vercel. There is no build step.
2. Under Settings, Environment Variables, add `SARVAM_API_KEY`, `TTS_MODEL` and `ADMIN_CODE` (at least 10 characters, made up by you).
3. Under Storage, add Upstash Redis and connect it to the project. Redeploy.
4. For live calls (optional): build an agent in Sarvam Voice Agents with two input variables, `mood` and `role`. Put its ids in `lib/live.js` and its key in `VOICE_AGENTS_KEY`.
5. Open `/setup.html`, enter the admin code, test one line, then prepare the languages.

`npm test` needs only Node 20 or newer. It uses a stand-in for Sarvam, so it costs nothing. `MOCK=1 npm run dev` runs the whole site with the same stand-in.

## Credits

Human baseline: SUBESCO by Sadia Sultana, M. Shahidur Rahman, M. Reza Selim and M. Zafar Iqbal, CC BY 4.0. Code written with AI assistance (Claude). 3D drawing: [three.js](https://threejs.org), MIT licence, in `public/vendor`. The 3D characters are our own, built from simple shapes in `public/stage3d.js`. Typeface: Anek by Ek Type, SIL Open Font License. Sound effects: CC0, by [Kenney](https://kenney.nl) and by authors on OpenGameArt and Freesound, through [game-sfx](https://github.com/ChrisWu132/game-sfx). See `public/sfx/LICENSE.txt`.
