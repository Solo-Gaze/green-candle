# Green Candle

A browser story game that teaches trading. You are 19, your family owes ₹3,00,000, and someone says there is money in the stock market. You have 24 months to learn how trading really works.

**For education only. This is not financial advice.** All companies and prices are made up.

**[Play it in your browser](https://solo-gaze.github.io/green-candle/)**

## What is in it
- A story in six chapters with choices and three endings
- A trading app with candlestick charts, stop-loss, targets and indicators
- A video app with nine short lesson videos, quizzes and a word list
- Scoring on your decisions, not on your profit
- Works on computers and phones, and saves in your browser

## Run it
You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it shows.

| Command | Does |
|---|---|
| `npm test` | Checks the rules, money, endings and charts |
| `npm run build` | Makes the finished site in `dist/` |

## Where things are
| Folder | Contents |
|---|---|
| `src/` | The game |
| `src/content/` | Story, lessons, quizzes and word list. Edit these without touching code |
| `docs/` | Story script and design document |
| `voice/` | Scripts that prepare the voice recordings |
| `test/` | Tests |

## Credits
- Built with React and Vite
- Lesson voice: AI-generated with ElevenLabs, using the library voice "Prashant Nair"
- Lettering: VT323, under the SIL Open Font License (`src/look/OFL.txt`)

## License
All rights reserved, see [LICENSE](LICENSE). You may play the game and read the code. Ask before you reuse any of it.
