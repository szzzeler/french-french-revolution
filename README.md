# French French Revolution

[**Play in your browser**](https://szzzeler.github.io/french-french-revolution/) · Created by [SZE](https://linktr.ee/szzzeler)

French French Revolution is a browser game for English speakers learning French. Its 16 beginner stages cover the alphabet, numbers and the present tense of *être* (to be) and *avoir* (to have).

Each lesson starts with a rhythm exercise. Then you put what you heard to use. Check a traveller’s name against a spoken spelling, pay the amount you hear at checkout, or choose the right verb to reply in a group chat.

## Choose an exercise

| Lesson | Stage 01 | Stage 02 | Stage 03 | Stage 04 |
| --- | --- | --- | --- | --- |
| [**L’alphabet**](https://szzzeler.github.io/french-french-revolution/#alphabet) | [Listen & Repeat](https://szzzeler.github.io/french-french-revolution/#alphabet-listen) | [Sound Match](https://szzzeler.github.io/french-french-revolution/#alphabet-sound-match) | [Passport Control](https://szzzeler.github.io/french-french-revolution/#alphabet-passport-control) | [Alphabet Invaders](https://szzzeler.github.io/french-french-revolution/#alphabet-invaders) |
| [**Les nombres**](https://szzzeler.github.io/french-french-revolution/#numbers) | [Listen & Repeat](https://szzzeler.github.io/french-french-revolution/#numbers-listen) | [Connect](https://szzzeler.github.io/french-french-revolution/#numbers-connect) | [Checkout](https://szzzeler.github.io/french-french-revolution/#numbers-checkout) | [Bingo](https://szzzeler.github.io/french-french-revolution/#numbers-bingo) |
| [**Être**](https://szzzeler.github.io/french-french-revolution/#etre) | [Listen & Remember](https://szzzeler.github.io/french-french-revolution/#etre-listen) | [Swipe It](https://szzzeler.github.io/french-french-revolution/#etre-swipe-it) | [Spot the right one](https://szzzeler.github.io/french-french-revolution/#etre-trust-issues) | [Text Me](https://szzzeler.github.io/french-french-revolution/#etre-text-me) |
| [**Avoir**](https://szzzeler.github.io/french-french-revolution/#avoir) | [Listen & Repeat](https://szzzeler.github.io/french-french-revolution/#avoir-listen) | [What’s in My Bag?](https://szzzeler.github.io/french-french-revolution/#avoir-bag) | [Memory Match](https://szzzeler.github.io/french-french-revolution/#avoir-memory) | [Avoir Blaster](https://szzzeler.github.io/french-french-revolution/#avoir-blaster) |

**For teachers** — Open a stage and select **Copy exercise link** to share it with students. Links open the exercise directly. Scores and preferences stay in each player’s browser.

**For players** — Use the arrow keys, WASD or touch pads in rhythm stages. Choose 0.5×, 1× or 2× speed. Seek along the timeline to practise a section, then restart for a scored run. Rhythm scores measure tap timing. The other games offer feedback and an end-of-stage review.

## Local development

The game uses TypeScript, Vite and the Web Audio API. With Node.js and npm installed, run the following from the repository root.

```sh
npm install
npm run dev
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Type-check the game and build the static player in `dist/`. |
| `npm run site` | Generate the standalone `FFR.html` and refresh the GitHub Pages entry point, `index.html`. |
| `node test.mjs` | Test the generated game, including navigation, timing, feedback and scores. Run after rebuilding the site. |
| `npm run release` | Build both versions, run the tests and package `FFR-itch.zip` using `zip`. |

GitHub Pages serves the root of `main`. Commit the generated `index.html` with game changes. The itch.io archive is a separate upload.

<details>
<summary>Lesson data, audio production and adding stages</summary>

### Être rhythm track

Edit lesson.json to change the nine two-word pairs. On est uses informal “we”. Audio files under public/audio use zero-based pair number and suffix 0 (pronoun), 1 (verb), 2 (connected French), 3 (English). Replace these WAV files with recordings or run python3 voices.py on macOS with ffmpeg and the Amélie and Samantha voices for local previews. Use original cleared recordings before publishing. Run python3 pace.py once after regenerating voices. Connected speech uses approximate second-word offsets in lesson.json (French then English, in milliseconds).

At 120 BPM there are 8 intro beats, 8 beats per pair, 4 per review pair and 4 outro beats. For a custom percussion track place a 60-second file in public/audio and set instrumental to ./audio/yourfile.wav. Adjust scheduling in audio.ts and display cues in main.ts together. Change colours and type in style.css.

Rhythm controls — use arrows, WASD (A left, S down, W up, D right) or touch pads. 90 arrows follow 54 clips. Tap once per word. Score is the rounded percentage of all arrows hit with Perfect or Good timing. Perfect hits light the target and play a short click. Perfect within 85 ms, Good within 190 ms. Reduced motion keeps the cue positions fixed. Edit rhythm.ts for the directions. To package, run npm run build then zip the contents of dist with index.html at the root.

### Adding a stage

Edit catalog.json to add entries under children in the order they should appear. A level contains lessons, and a lesson contains stages. Give each entry a name and description. An entry without children or a registered game appears as Coming soon. To make a stage playable, add a unique game key to its entry and register matching enter and leave functions in the createMenu call in main.ts. Keep stage-specific lesson data separate. The current lesson.json is for etre-listen. Rebuild with npm run build and npm run site and run node test.mjs before packaging.

### Languages

The current release forces English and hides the selector. Set multilingual to true in menu.ts to restore the options. The ffr.locale setting uses browser storage. Scores share the stage key across languages. Lesson cues are French. Hit feedback and combo rewards are English. languages.ts contains interface strings and translations.json contains two-token responses per row. Run python3 localvoices.py on macOS with Sinji, Luciana and ffmpeg for preview clips. Cantonese spaces mark cue boundaries and are hidden in play. Brazilian Portuguese uses tu for the singular informal form and vocês for the plural. Farsi uses browser Persian speech synthesis if available (timing approximate), otherwise French repeats with Persian text. Review all audio and voice rights before public distribution.

### Speed
Select 0.5×, 1× (default) or 2× before playing, mid-track or while paused. Changing speed preserves progress and combo. The selection is remembered per stage. Scores are shared across speeds. New stages can use speedPicker from speed.ts with a unique stage ID. Run python3 speeds.py after changing voice clips to regenerate the pitch-preserving variants with ffmpeg before building.

### L’alphabet

Beginner opens with an A–Z soundboard and a 52-cue rhythm lesson. The first pass gives two seconds per letter at normal speed, the review gives one. The pronunciation guide uses broad IPA. The score measures tap timing only. The alphabet-listen and etre-listen keys keep the lessons independent.

alphabet.json rows contain the letter, a French speech synthesis prompt and IPA. Only the letter and IPA are displayed. Run python3 alphabet.py then python3 speeds.py to regenerate preview recordings on macOS. Check pronunciation with a French speaker before public release.

Click or drag the timeline to practise a section. With keyboard focus on the slider, arrows move one second and Shift + arrows move five. Home and End jump to either end. Seeking resets the combo and switches to unscored practice until Restart or a fresh run.

### Les nombres
The numbers-listen stage uses numbers.json (numeral, French spelling, broad IPA, English spelling). It counts 0–20 then 30 through 100 in tens. Each number has a French cue followed by an English cue. At 1× a two-second intro and 58 one-second cues take one minute. Run python3 number_audio.py then python3 speeds.py to refresh audio.


### Avoir

The rhythm track uses `avoir.json`. Memory Match and Avoir Blaster reuse its French audio. What’s in My Bag? uses `bag.json` and the recordings generated by `bag_audio.py`.

### Numbers · Checkout
Open #numbers-checkout for ten randomised rounds with one purchase each and no repeated prices. Prices are whole Canadian dollars, stored internally in cents. Replays, Undo and Clear are free. Only the first Pay submission for each purchase counts toward the percentage. An incorrect payment or Skip replays the price and shows the amount with its French spelling. Incorrect payments and skips earn no point. The learner reviews the answer and continues without paying again.
Run python3 checkout_audio.py on macOS with the Amélie voice and ffmpeg to refresh checkout.json and the price WAV files. Keep the item names in checkout.ts aligned with the price groups.

### Numbers · Bingo
Open #numbers-bingo to play a single-player 4 × 4 game. The card draws 16 unique numbers from the Stage 1 vocabulary. The caller uses the French number clips in random order without replacement. Replays are free. A wrong guess gives a written hint and repeats the call until the learner marks the right tile. Any full row, column or diagonal ends a round. Each of three rounds gets a fresh card. The saved score is first-try matches divided by total calls across all three rounds.

</details>
