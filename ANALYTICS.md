# Game analytics

No live provider, Google tag, analytics cookies, event history or identifiers are installed. Existing local game progress remains independent. The game never reads saved scores into analytics. Consent defaults to off on every load.

## Event contract

Every event uses a known page_id, game_version from package.json and platform_id (web for the standalone Pages build, itch for the Vite distribution, development for Vite dev). Level, lesson and stage IDs come from the catalog when applicable. Keep IDs stable and bump the package version for releases.

| Event | Trigger and extra fields |
| --- | --- |
| page_view | A different known screen opens, including direct exercise links |
| stage_start | A new attempt begins. Auto-start boards begin on entry. Invaders and rhythm wait for play. |
| stage_restart | Restart or play again after starting. A new start follows when play begins. |
| answer_submit | outcome is correct, wrong, skipped or timeout. Counts attempts including retries. Rhythm counts taps, excluding practice taps. |
| stage_complete | One scored finish per attempt, including game over. score_percent ranges from 0 to 100. |
| practice_complete | Rhythm practice ends without a score |
| audio_replay | Manual playback, with source exercise or review. Automatic corrections are excluded. |
| speed_change | Player changes speed to 0.5, 1 or 2 |
| exercise_link_copy | Successful clipboard write for a menu or exercise link |
| next_stage_click | Progression button, with next_stage_id |
| feedback_submit | Reserved for a future successful feedback submission. Never include feedback text. |

## Future integration

After privacy and school review, supply a preference interface and a provider adapter. Call setAnalyticsConsent(true, adapter) only after opt-in. Call setAnalyticsConsent(false) on withdrawal and disable the provider separately. Never load a vendor before permission. Keep the adapter free of raw URLs, query parameters, names, typed answers, persistent player IDs and contact details. Disable automatic page views and automatic link collection if using the manual events. Verify one view per route in a test property. No past events are queued. For comparable full attempts enable before entering a stage.

Run npm run build, npm run site and node test.mjs. The test adapter runs in isolation and never contacts Google.
