# Equilibrium Park! (CHEM 3A Ch 13 equilibrium · CHEM 1B Ch 13 & 15)

Study game for CHEM 3A, matched to the Lecture 28–29 equilibrium slides. Live at https://itsdrdan.github.io/equilibrium/

Current version: 6.0

- CHEM 1B (v6): a "Your course" switch (CHEM 3A / CHEM 1B) sits above the start path; `?course=1B` sets it (saved on the device). 1B adds 🧊 K, Q & ICE (OpenStax Ch 13: Q vs K, Kp = Kc(RT)^Δn, scaling/adding K, ICE tables with a two-step set-up-the-Change-row question, small-x shortcut vs. quadratic) and 🧂 Solubility & Ksp (Ch 15: Ksp expressions, Ksp ⇄ molar solubility, common ion, Q vs Ksp precipitation, selective precipitation, Kf/complex ions, coupled equilibria). Ride Line is 3A-only; the 1B Skill Check uses the 1B topic plan. Deep links: `?course=1B&mode=ice`, `?course=1B&mode=ksp` (a 1B-only mode in `?mode=` also switches the course). The Study Hub links 1B Ch 13 → ice and Ch 15 → ksp.

- `index.html`: the whole game (standalone). Loads the brand kit (`games/brand/itsdrdan.css`, `embed.js`) and `games/track.js` for anonymous stats.
- Modes: 🎢 Ride Line (theme-park line model of equilibrium), 🔬 Particle Lab (five live reactions incl. the blood buffer; particles collide like billiard balls and react only at collisions), ↔️ Shift It! (Le Châtelier predictions + real-world medical, biology, engineering scenarios), 🧠 Big Ideas & K, 🧮 Calculate K, 🎯 Skill Check (10 questions → study plan).
- First-time tour: `games/brand/tour.v2.js` (since v5.3; v1 before) walks a new student through the page once per device (7 short steps; the steps are listed at the end of `tools/page-src.html`). It never starts on its own over a deep link, for a returning student, or in a small frame; the 🧭 Tour button beside "How to use this game" replays it.
- Deep links (v1.1): `?mode=ride|lab|shift|ideas` opens that mode; `&sys=no2|hi|fescn|hb` picks the Particle Lab reaction (for example `?mode=lab&sys=hb`). A link sets the mode for that visit only and scrolls to the game. The CHEM 3A textbook's Explore It boxes use these.
- `assets/`: logo, mode and achievement badges (256 px WebP, cut from the ChatGPT art sheets).
- 📺 Present to class (v5.2, hidden teacher switch): add `?present` to the link (or press Shift+P on a laptop) to send 5 or 10 Skill Check questions to the Final Boss Class Game (`../finalexam/assets/present.js`: projector, phones, teams, teacher report). Typed Calculate K answers become A–D with the game's own slips as wrong choices; three-choice shift questions get a fourth misconception choice; lab tasks and build-K are skipped. See finalexam INSTRUCTORS.md.
- Source: edit `tools/page-src.html` (page, questions) and `tools/engine-src.js` (simulation), then `node tools/build.js` to rebuild `index.html`.
- `tools/diag-collide.js`: per-lab physics report (share of reactions at real collisions, temperature drift, particle conservation); also run inside check.js.
- Tests: `node tools/check.js` (every question has an answer and a reason for each wrong choice; the simulation shifts the way Le Châtelier predicts for every animated stress; ride-line model) and `node tools/lengths.js` (how often the right answer is the longest choice). `node tools/check-1b.js [N]` re-solves every CHEM 1B number independently (bisection solvers, salt charge balance, molar masses from `questionbank/data/elements.json`, sig figs, a reason for each wrong choice).

Game design and chemistry by ItsDrDan. Code written with AI assistance (Claude) and checked by the author. © ItsDrDan, all rights reserved; free to play, reuse by permission only (see LICENSE).
