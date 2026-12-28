# French French Revolution — Être

Open FFR.html directly in a desktop browser. Press Start track. Space toggles playback when focus is outside controls. ↺ starts over. The device’s reduced motion setting freezes the background.

For development use npm install and npm run dev. Run npm run build for a static dist folder. Run node standalone.mjs to refresh FFR.html and node test.mjs for a simulated playback test.

Edit lesson.json to change the nine two-word pairs. On est uses informal “we”. Audio files under public/audio use zero-based pair number and suffix 0 (pronoun), 1 (verb), 2 (connected French), 3 (English). Replace these WAV files with recordings or run python3 voices.py on macOS with ffmpeg and the Amélie and Samantha voices for local previews. Use original cleared recordings before publishing. Run python3 pace.py once after regenerating voices. Connected speech uses approximate second-word offsets in lesson.json (French then English, in milliseconds).

At 120 BPM there are 8 intro beats, 8 beats per pair, 4 per review pair and 4 outro beats. For a custom percussion track place a 60-second file in public/audio and set instrumental to ./audio/yourfile.wav. Adjust scheduling in audio.ts and display cues in main.ts together. Change colours and type in style.css.

Optional rhythm mode: use arrows, WASD (A left, S down, W up, D right) or touch pads. 90 arrows follow 54 clips. Tap once per word. Score is the rounded percentage of all arrows hit with Perfect or Good timing. Perfect hits light the target and play a short click. Perfect within 85 ms, Good within 190 ms. Reduced motion keeps the cue positions fixed. Edit rhythm.ts for the directions. To package, run npm run build then zip the contents of dist with index.html at the root.

## Expanding the game

Play opens the level list. Choose Beginner → Être → Listen & Remember → Start track. Use Up/Down and Enter, or click. Escape or Back returns one screen and ends an active run.

Edit catalog.json to add entries under children in the order they should appear. A level contains lessons, and a lesson contains stages. Give each entry a name and description. An entry without children or a registered game appears as Coming soon. To make a stage playable, add a unique game key to its entry and register matching enter and leave functions in the createMenu call in main.ts. Keep stage-specific lesson data separate. The current lesson.json is for etre-listen. Rebuild with npm run build and node standalone.mjs and run node test.mjs before packaging.

## Languages

The current release forces English and hides the selector. Set multilingual to true in menu.ts to restore the options. The ffr.locale setting uses browser storage. Scores share the stage key across languages. Lesson cues are French. Hit feedback and combo rewards are English. languages.ts contains interface strings and translations.json contains two-token responses per row. Run python3 localvoices.py on macOS with Sinji, Luciana and ffmpeg for preview clips. Cantonese spaces mark cue boundaries and are hidden in play. Brazilian Portuguese uses tu for the singular informal form and vocês for the plural. Farsi uses browser Persian speech synthesis if available (timing approximate), otherwise French repeats with Persian text. Review all audio and voice rights before public distribution.

## Speed
Select 0.5×, 1× (default) or 2× before playing, mid-track or while paused. Changing speed preserves progress and combo. The selection is remembered per stage. Scores are shared across speeds. New stages can use speedPicker from speed.ts with a unique stage ID. Run python3 speeds.py after changing voice clips to regenerate the pitch-preserving variants with ffmpeg before building.

## L’alphabet

Beginner opens with an A–Z soundboard and a 52-cue rhythm lesson. The first pass gives two seconds per letter at normal speed, the review gives one. The pronunciation guide uses broad IPA. The score measures tap timing only. The alphabet-listen and etre-listen keys keep the lessons independent.

alphabet.json rows contain the letter, a French speech synthesis prompt and IPA. Only the letter and IPA are displayed. Run python3 alphabet.py then python3 speeds.py to regenerate preview recordings on macOS. Check pronunciation with a French speaker before public release.

Click or drag the timeline to practise a section. With keyboard focus on the slider, arrows move one second and Shift + arrows move five. Home and End jump to either end. Seeking resets the combo and switches to unscored practice until Restart or a fresh run.

## GitHub Pages and itch.io

Run npm run release after editing game-template.html, styles, code or assets. Commit the generated index.html with your changes. GitHub Pages serves main from the repository root directly into the game. The previous docs URLs forward to the game, keeping lesson hashes. Upload FFR-itch.zip separately to itch.io.

## Les nombres
The numbers-listen stage uses numbers.json (numeral, French spelling, broad IPA, English spelling). It counts 0–20 then 30 through 100 in tens. Each number has a French cue followed by an English cue. At 1× a two-second intro and 58 one-second cues take one minute. Run python3 number_audio.py then python3 speeds.py to refresh audio.

## Sharing exercises
The live site uses #levels, #beginner, #alphabet, #numbers and #etre for selection screens. Stage URLs use the catalog game ID. Give each new level and lesson a unique slug. Copy exercise link opens the stage before playback, with the student's own settings and scores.

### Numbers · Checkout
Open #numbers-checkout for ten randomised rounds with one purchase each and no repeated prices. Prices are whole Canadian dollars, stored internally in cents. Replays, Undo and Clear are free. Only the first Pay submission for each purchase counts toward the percentage. An incorrect payment or Skip replays the price and shows the amount with its French spelling. Incorrect payments and skips earn no point. The learner reviews the answer and continues without paying again.
Run python3 checkout_audio.py on macOS with the Amélie voice and ffmpeg to refresh checkout.json and the price WAV files. Keep the item names in checkout.ts aligned with the price groups.

### Numbers · Bingo
Open #numbers-bingo to play a single-player 4 × 4 game. The card draws 16 unique numbers from the Stage 1 vocabulary. The caller uses the French number clips in random order without replacement. Replays are free. A wrong guess gives a written hint and repeats the call until the learner marks the right tile. Any full row, column or diagonal ends a round. Each of three rounds gets a fresh card. The saved score is first-try matches divided by total calls across all three rounds.
