# Game Design (working title: *Green Candle*)

This describes version 1 as built. The code is in `src/`, and the story text is in `src/content/`.

## 1. Concept
A browser story game. The player sits at a desk, learns trading on a computer and helps the family clear a debt. Seated, first-person view. No character movement.

The point of the game: savings and tuition pay the debt. Trading adds or loses a little. What the player really learns is to limit losses and to stop.

## 2. Game loop
Story scene → lesson video → practice task → trades → choice → quiz → save.

Each chapter uses the parts it needs, not all of them.

## 3. Screens
| Screen | Contents |
|---|---|
| Start | New game, Continue, Settings |
| Character select | Name, son or daughter |
| Room | Desk, monitor, phone, door, bill pile, account book, calendar with months left, green candle |
| Computer | Two apps: Trading and Videos, with a dock to switch between them |
| Trading app | Practice and real trades, account book, money and debt |
| Video app | The nine lesson videos, the glossary under Words, and the quizzes |
| Phone | Messages from Ravi and Vicky |
| Dialogue | Speaker, text, choices |
| Result | Score for each check, feedback, what to revise |
| Ending | Where the money came from, discipline score, replay |

Free practice in the Trading app opens after the sizing task in Chapter 3. The account book appears when Ravi gives it at the end of the Prologue. When the story needs the computer, it opens the right app by itself. Switching to the other app keeps an open trade and pauses it.

**Phones:** the same game in one column, decided from the start. The chart sits above the order form, and the dock becomes the bar at the bottom. It must work at 360 px wide with no sideways scrolling.

### Look
Dark and grainy, like an old video tape of a room with one candle lit. Only the look is borrowed from that style, no other game's rules, objects or ideas.
- **The room and the people are low-resolution pictures** with few shades and some dirt. `src/Grit.jsx` turns the smooth drawings into that picture and works out the light.
- **Light tells the story.** The room is black except near the candle and the computer. The candle grows as the debt falls, so its light reaches further. On the start screen only the candle is lit.
- **Opening the computer puts the whole room out of focus** behind it.
- **What people say runs along the bottom like a caption,** centred on black, with no box.
- **Colours have one job each.** Amber, the colour of the flame, marks the next thing to press. Green and red mean gain and loss.
- **Letters:** VT323 for everything, a free typeface that looks like old video-tape lettering. It is stored in `src/look/` with its licence.
- Square corners, outlined buttons, and faint screen lines on the lesson videos.
- All colours are set at the top of `src/style.css`.

## 4. Trading desk
- Candlestick chart with 70 candles of history. It reveals up to 30 more, one at a time. The player can pause.
- Buy, sell now, quantity, market or limit order, stop-loss, target.
- Tap the chart to set the stop or target, or type the price.
- A button fills in the quantity for 1% risk at the chosen stop.
- Indicators from Chapter 4: moving average, RSI, MACD, volume.
- Before each trade the player picks one reason: dip in an uptrend, bounce from support, breakout above resistance, or "it just feels right". A written note is optional. Both go in the account book.
- The player can skip any chart. Some charts are downtrends, where skipping is the best move.
- Buy first and sell later. Short selling is left out of version 1.

### How orders fill
| Case | Rule |
|---|---|
| Market buy | Fills at the last price |
| Limit buy | Fills at the limit, or at the open if the candle opens lower. Expires after 8 candles |
| Stop or target reached | Exits at that price |
| Candle opens past the stop or target | Exits at the open, so a stop can lose more than planned |
| One candle touches both stop and target | Counts as the stop |
| Chart ends | Sold at the last price |
| Cost | Flat ₹20 for each completed trade |

### Prices
Prices are made up. The history follows one of four shapes: uptrend, support, breakout or downtrend. The hidden part is a random walk. Good setups lean very slightly in the player's favour, and downtrends lean against. Charts must never allow easy money: a test checks this.

## 5. Scoring
Each trade is scored out of 100 on the decision, not the profit.

| Check | Points |
|---|---|
| Reason matches the chart | 20 |
| Reason given, but the chart showed a different good setup | 10 |
| "It just feels right", or buying in a downtrend | 0 |
| Set a stop-loss before entry | 30 |
| Risk was 1% of capital or less | 30 |
| Followed the plan | 20 |

**Followed the plan** means there was a stop, it was never moved further away, and the trade ended in one of these ways: the stop, the target, the end of the chart, or a sale after the reason was gone. The reason is gone when a candle closes below the recent low, or back below the level it broke out of. Raising the stop is allowed.

**Scoring starts in Chapter 4,** because stop-loss is not taught until Chapter 3. The first practice trade and free practice are never scored into the result.

### Discipline
```
discipline = 70% × average trade score + 30% × story score
```
The story score starts at 50 and stays between 0 and 100.

| Choice | Story score | Money |
|---|---|---|
| Promise Ravi "Deal." | +5 | |
| Buy on Vicky's tip | −35 | −₹3,000 |
| Refuse the tip | +15 | |
| Deposit in the forex app | −35 | −₹5,000 |
| Check RBI's lists | +15 | |
| Help Vicky report it | +10 | |
| Put the phone down | −5 | |
| Take a break after three losses | +15 | |
| Trade again at once to win it back | −20 | The 20 trades start again |

Falling for both the tip and the forex app puts the best ending out of reach, even with perfect trades.

### Endings
| Ending | Condition |
|---|---|
| The Green Candle | Discipline 75 or more, and at least ₹60,000 in the account |
| Still Learning | Discipline 50 to 74, or 75 and more with under ₹60,000 |
| The Hard Lesson | Discipline under 50. Replay from Chapter 3 |

The ₹60,000 on the table happens only in The Green Candle. The other two endings have their own evening.

### Unlocking
Each quiz has five questions and passes at 60%, so three right. A chapter opens when the tasks before it are done and the quiz is passed. A failed quiz shows the right answers and can be retried at once.

## 6. Money
| Item | Amount |
|---|---|
| Debt, interest included | ₹3,00,000 |
| Family pays ₹10,000 a month for 24 months | ₹2,40,000 |
| Last instalment in month 24 | ₹60,000 |
| Savings at the start | ₹20,000 |
| Tuition, ₹3,000 a month for 24 months | ₹72,000 |
| Account at the end, before trading and mistakes | ₹92,000 |

Dad's salary only covers the house. The ₹10,000 a month comes from Mom's tailoring and Dad's weekend shifts, which Mom explains in Chapter 2.

The account is never a fixed number. It is always the list of payments plus the result of the ten real trades. With 1% risk those ten trades usually add or lose a few hundred to a few thousand rupees.

Practice money is ₹1,00,000 and is kept apart from story money.

## 7. Save data (localStorage)
Example: after buying on Vicky's tip in Chapter 3.
```json
{
  "version": 1,
  "name": "Anu",
  "child": "daughter",
  "seed": 48213,
  "chapter": 3,
  "step": 5,
  "story": 20,
  "debt": 300000,
  "flags": { "deal": true, "dad": "open", "tip": true },
  "ledger": [
    { "label": "Savings at the start", "amount": 20000 },
    { "label": "Rocket Motors, Vicky's tip", "amount": -3000 }
  ],
  "journal": [],
  "charts": 0,
  "checkpoint": { "chapter": 3, "step": 0 }
}
```
- Cash is added up from `ledger` and `journal`, here ₹17,000. It is not stored, so it can't go wrong.
- Discipline and unlocked items are worked out the same way.
- `checkpoint` is a full copy of the save at the start of Chapter 3, shortened here. The Hard Lesson goes back to it.
- The game saves after every scene and trade, in one browser. Clearing browser data deletes it.

## 8. Content data
Story, lessons, quizzes and glossary are JSON, so you can edit them without touching code.

| File | Contents |
|---|---|
| `story.json` | Chapters, endings, final card |
| `lessons.json` | The parts of each lesson video and the picture each one shows |
| `quizzes.json` | Five questions for each chapter. The right answer is always first, and the game shuffles them |
| `glossary.json` | Words for each chapter |
| `voice.json` | Which recording belongs to which part of a lesson. Made by `voice/split.mjs`, don't edit by hand |

A chapter is a list of steps, played in order:
```json
{ "who": "Vicky", "mood": "happy", "phone": true, "sound": "buzz", "say": "Rocket Motors will double this week." },
{ "choice": [
  { "label": "Buy with ₹10,000 of savings", "story": -35, "set": { "tip": true },
    "ledger": { "label": "Rocket Motors, Vicky's tip", "amount": -3000 } },
  { "label": "Refuse", "story": 15, "set": { "tip": false } }
] },
{ "if": { "tip": true }, "who": "me", "say": "Three thousand rupees. Gone. That's a month of tuition." }
```
| Step | Does |
|---|---|
| `say` | One line. `who` is the speaker, and without it the line is narration |
| `choice` | Options, with what each one changes |
| `if` | Shows the step only when the flags match |
| `lesson`, `task`, `quiz` | Opens it on the computer |

Words you can use in text: `{name}`, `{child}`, `{cash}`, `{trading}`.

Chart candle: `{ "o": 250, "h": 256, "l": 247, "c": 253, "v": 12000 }`

Companies and prices are made up. This avoids data licensing and looks nothing like stock advice.

## 9. Lesson videos
Nine short videos in the Video app. They are drawn live in the browser, not stored as video files. So they load fast, stay sharp on any screen, and change when you edit the text. Each has a recorded voice, play and pause, a scrubber, speed, captions, mute, and buttons to jump between parts.

| Chapter | Lessons |
|---|---|
| 1 | Shares and the stock market |
| 2 | The candlestick. Trends, support and resistance |
| 3 | Stop-loss and position size |
| 4 | Indicators. When to enter and exit |
| 5 | Forex and leverage. Crypto |
| 6 | Plan, drawdown and charges |

### The voice
One AI-generated voice reads the nine lesson videos, and the start screen says so. The story has no narrator: narration and the characters' lines are text on screen. The video player has mute and caption buttons, and Settings and the menu have a switch called "Voice in videos".

- Voice: Prashant Nair, from the ElevenLabs voice library, voice id `XWBnHn9U9jH8OYZ1nfdO`, model `eleven_v4`.
- `voice/script.mjs` writes `voice/lessons.txt` from the game's own text. It also spells out amounts, so ₹1,00,000 is read as "one lakh rupees".
- `voice/split.mjs` cuts a long recording into one file for each part of a lesson.
- If you change a part's words, its old recording is no longer used. That part is silent, with the words on screen, until you record it again.

## 10. Glossary (unlocks by chapter)
1. Share, exchange, broker, demat account, market order, limit order
2. Candle, wick, uptrend, downtrend, support, resistance
3. Stop-loss, target, position size, risk-reward, FOMO
4. Moving average, RSI, MACD, volume
5. Forex, leverage, crypto, Alert List, scam
6. Trading plan, drawdown, brokerage and charges

## 11. Art and sound
- All art is drawn in code, so there are no image licences.
- Room in three states: heavy debt (night rain), halfway (dusk), cleared (first light). It stays dark in all three.
- The green candle on the desk grows as the debt falls.
- Portraits: player (son and daughter), Mom, Dad, Ravi, Vicky, each neutral, worried and happy.
- The voice in the lesson videos is recorded with ElevenLabs, see section 9. The story has no narrator.
- Other sounds made in code: knock, phone buzz, click, order filled, stop hit, calm music. Music is off until the player turns it on.

## 12. Tech
React + Vite and localStorage, nothing else.

The chart is our own SVG drawing. Lightweight Charts requires a visible TradingView notice and link, which clashes with the rule in section 14 about not linking to trading apps.

| Command | Does |
|---|---|
| `npm install` | First-time setup |
| `npm run dev` | Runs the game while you edit |
| `npm test` | Checks the rules, money, endings and charts |
| `npm run build` | Makes the finished site in `dist/` |

Run `npm test` after you change the story or any score.

## 13. Order of work
1. Done: dialogue, save and resume, desk, chart, practice trading, scoring, all chapters, art and sound.
2. Next: test the Prologue to Chapter 3 with a few friends, on phones and computers. Watch where they stop or get confused.
3. Then fix what they found, and test Chapters 4 to 6.
4. Later, only if needed: recorded voices for the characters, logins so a save moves between devices.

**Known limit:** leaving the desk during an open trade drops that trade without a score. The player gets a new chart, so the old one can't be replayed, but a losing trade can be escaped this way.

## 14. Before release
- Show an "education only, not financial advice" notice. It is on the start screen.
- Recheck every rule, tax rate and statistic against the official source, since they change. These are the ones in the game:
  - 87.7% of individual traders lost money in equity futures and options in 2025-26 (SEBI)
  - Crypto gains taxed at 30%, plus surcharge and cess, and 1% deducted on transfers
  - RBI's Alert List, which is not complete, and RBI's list of authorised platforms
  - Helpline 1930 and cybercrime.gov.in for reporting fraud
- Don't link to or promote any broker or trading app.
- Ask someone who knows Indian securities rules to read the lessons before you share the game widely.
- Check the licences of any fonts, music or art you add. VT323 is under the SIL Open Font License: keep `src/look/OFL.txt` with the code.
- Check that your ElevenLabs plan allows commercial use before you sell the game or show ads in it.
