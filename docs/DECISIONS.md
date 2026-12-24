# Decisions log

Decisions made within the GDD where the spec left room. Newest at the bottom.

## M0 / M1

1. **Stack**: three 0.186, Vite 7, Vitest 3, TypeScript 5.9 (strict), Playwright 1.56 (matches the pre-installed Chromium). No physics engine.
2. **Coordinates**: +x east (screen right), +z south (towards camera), y up. The camera never rotates, so screen-space input maps directly to world x/z.
3. **Fonts**: Fredoka 600 (display) + Nunito 700/800 (body), Latin subset woff2 from @fontsource, bundled (~48 KB). Latin-ext will be added with de/pl/tr locales.
4. **Music** is procedural WebAudio (lazy chunk, ~1.3 KB) instead of a 600 KB file. Same "lazy after gameplayStart" rule, near-zero bytes.
5. **Pads sit on the interaction spot** of what they unlock (basket, crate front, pile). After unlocking, the coach is already standing where the next action happens.
6. **Bus arrivals start when the Shooting Goal is unlocked** (≈ beat "≤ 20 s"), so the first minute has no idle trainees. The first trainee is always "Leo", Rare, FW.
7. **Trainees graduate and leave in M1** (graduation bonus dropped on the desk pile). M2 replaces this with the podium sell/promote decision.
8. **Objective priority** (also drives the economy bot): tutorial cash → affordable pad → collect cash that makes the next pad affordable → refill a starving station → sign at desk → keep baskets topped up → collect any pile → save up. Putting "sign" above "refill" soft-locked the economy in bot runs (every basket empty, coach stuck signing), so it sits below.
9. **Signing is capacity-gated**: the desk only signs when Σ(lanes + 3 queue slots) has room; the desk shows a red "Full" tag otherwise. This prevents unbounded queues.
10. **Ball Boy (first automation) is in M1** because §5.2 puts it at ~3:00, inside the M1 "first ~5 min" window. The bot lands it at 2:15–2:35 (focused) and ~3:00 (distracted).
11. **Area 1 has 15 pads / 20 stars in M1.** M3 adds the remaining ~10 (changing room, office, receptionist, podium, squad bench, kick-off pad, Area 2 gate) to reach ~25.
12. **Save blob shape**: `{ v, created, lastSeen, game: SimState, settings, stats }`. The GDD's flat field list (cash, pads, trainees…) lives inside `game`, so one structure is shared by save, tests and the bot. Agent paths are transient and recomputed after load.
13. **Rendering**: static scenery is merged into 3 vertex-coloured meshes. Each station/object is one merged mesh, and humanoids are 14 InstancedMeshes (one per body part / hair style). One shared Lambert material. A busy scene uses ~36 draw calls and ~82k triangles.
14. **Faces**: one 512×256 canvas atlas (8 variants) on a sphere-cap patch, offset per instance through an instanced UV attribute (onBeforeCompile).
15. **Labels, popups and flying coins are DOM**, projected each frame from pooled keyed elements, so text stays crisp at any DPR and is localisable. Labels under the top HUD band are dimmed.
16. **Quality tiers**: desktop → High (shadows, DPR 2), unless deviceMemory ≤ 4 (→ Mid). Phones → Mid, or Low when deviceMemory ≤ 4 / iOS < 15. The watchdog steps down after 3 s below 45 FPS and locks to 30 FPS at Low. The Graphics setting offers Auto/Low/High as specified (Mid is reachable only via Auto).
17. **SDK init timeout 2.5 s**, then the mock is used. A blocked or slow SDK script can never hold back gameplayStart.
18. **Mock ads default to `adsDisabledBasicLaunch`**, mirroring Basic Launch. With `VITE_ADS=off` the wrapper never calls the adapter.
19. **E2E runs against a production build with test hooks** (`--mode e2e` → `VITE_TEST_HOOKS=1` → `window.__wk`). The debug overlay and hooks are compiled out of the normal prod build.
20. **Touch e2e uses CDP touch events** (real pointerType `touch`) on Chromium device emulation. WebKit isn't installed in CI, so the iPhone profile runs on Chromium with iPhone viewport/UA/touch.

## Art overhaul

21. **`docs/ART_BIBLE.md` overrides GDD §8 and the size budget** (user directive): dark void + raised plot, rigged CC0 characters, CC0 prop packs, initial ≤ 6 MB, tris ≤ 400 k.
22. **Asset sources reachable from the build environment**: KayKit packs (official GitHub repos, CC0) clone fine and are imported into `assets-src/kaykit/` with their licence files (Furniture, Prototype, City Builder, Restaurant Bits). kenney.nl, quaternius.com and itch.io are blocked by the sandbox network policy; Kenney Mini Characters must be supplied by the user. Third-party GitHub re-bundles of mixed packs were rejected (unverifiable licence provenance).
23. **Touch hint**: the initial input method uses `matchMedia('(pointer: coarse)')` as well as the SDK device type, and the first pointer event of any type switches the hint immediately (fixes WASD hint in phone emulation with the mock platform).
24. **"Chairs" → "benches"** in all player-facing names (football-themed furniture).
25. **Characters: Kenney Mini Characters (CC0, supplied by the user)**, one GLB per model (GLTFLoader renames duplicate bone names inside one file), clips shared from `male-a` (idle, walk, sprint, sit, holding-both = carry, emote-yes = cheer, attack-kick-right = kick, pick-up, interact). Kids ×1.6 (~1.1 m), adults ×1.85.
26. **Kit recolouring at build time + runtime tint**: `tools/kit-remap.ts` moves shirt/shorts/socks UVs into four unused white palette cells (rows 0–1); a Lambert `onBeforeCompile` tints those cells per role (academy kit, coach tracksuit, staff orange bib, random casual). Skin, shoes, hair and faces keep the original palette. Materials are cached per kit and share one program.
27. **Head merged into body skin** (identical skins) → 1 draw call per character. Showcase: 24 characters, ~90 draw calls including shadow passes, ~280 k triangles.
28. **Roles**: coach = `male-c` (cap), staff = `male-b`/`male-d`, trainees = the remaining eight. `female-a` is excluded from trainees (she holds props).
29. **Portrait width 9.5 m** instead of the art bible's ~10–11 m: at 10.5 m characters drop to ~5 % of the viewport height. Landscape keeps 17 m.
30. **KayKit scale fixes**: Furniture/Restaurant bits are modelled at ~2× real scale (×0.45–0.85); City Builder bits at ~0.2× (×4–6). Brown KayKit trash bags read as rocks → replaced with coded academy bins.
31. **Contact AO** = merged radial/linear gradient decals (under props, along wall bases) + baked vertex AO on coded geometry; no SSAO/post.
32. **Pads 1.3 m** (was 2.2 m). Ghost holograms render after pads (`renderOrder`), price label sits on the front half of the pad so it never covers the ghost.
33. **Gameplay moved onto the diorama** with the same pad/station ids. Save v2 migration flags `relayout`; on load the sim puts the coach at spawn and each trainee/staff at the logical spot for its state, while cash, pads, stations and stats are kept.
34. **Retune for the bigger layout** (longer walks, gate detours): coach 6.0 m/s, training fees +1, Ball Boy $175 after bench + cone lane 2, flags $75 after the wall, cooler after the sprint track. Bot: first automation 2:15 (focused) / 2:50 (distracted); all §5.1 beats pass.
35. **Arriving trainees go straight to a free desk** instead of sitting first (the reception is far from the bus).
36. **Icon atlas** rendered once at start in a separate short-lived WebGL context (toDataURL), then disposed: no `readPixels` stall warnings on the main context.
37. **Initial download** now includes the Area 1 GLBs (characters + props): ~1.7 MB transferred, within the 6 MB art-bible budget. The KayKit city pack is not shipped until a later area needs it.
38. **Street z-fighting fixed**: the street base block's top was coplanar with the asphalt plane, which caused flickering bands. The block now sits 4 cm lower, and the bus-stop sign stands at street level.
39. **The changing room has a job** (playtest feedback that it felt pointless): signed trainees walk to a changing-room bench, sit for `trainee.changeTime` with a 👕 bubble, switch from casual clothes into the academy kit with a puff, and then head to a station. If all 6 bench seats are taken they skip straight to the station, so this can't soft-lock. Trainees in `toLocker`/`changing` count against training capacity. The view-only "filler" kids are removed (one was clipping into the construction barrels).
40. **Less crowding**: bus every 13 s (was 9), station queues hold 1 (was 3). Removed the free-kick mannequins from the shooting lane and the decorative plaza ball rack that blocked the walk to the pitch gate. The dugout is now open-topped because its roof hid the drills from the camera. The dead-end alley between the clubhouse and the pitch fence is blocked, since the bot could get trapped there.
41. **Decor does something** (`BALANCE.perks`, shown on the pad and toasted on unlock): Bunting +20% training fees, Water Cooler trains 20% faster (now $110 after the bunting, before the Ball Boy), Team Bench gives a 2× graduation bonus. Ball Boy is $185.
42. **Less hand-holding**: the 3D guide arrow and the edge pointer show only for the first 3 unlocks. After that they appear only when the coach has stood still for 5 s. The objective pill stays as a passive hint.
43. **Bigger Area 1** (playtest: "map too small"). The plot grows from 27×19 m to 34×24 m. The clubhouse keeps its size and moves to the north-west corner. The pitch grows from 14×7 m to 20×9 m, each drill zone is wider and further from its neighbours, and the lanes are spaced further apart. The track is 18 m long, and the plaza and construction sites spread out. The ball crate moves to the middle of the plaza so ball runs to the far passing wall stay short. Decor that used to be hard-coded in the unlockable builders now reads its position from `AREA1.objects`. Rebalanced for the longer walks: coach 6.8 m/s, trainees 4.0, Ball Boy 3.8; Ball Boy $165, cooler $70. Old saves are snapped onto the new layout by the existing relayout path (piles follow the defs; agents re-path).
44. **Camera width** moves to `BALANCE.camera` and is chosen from screenshot sweeps (landscape 17/19/21/23 m, portrait 9.5–12.5 m). 21 m landscape and 11 m portrait show most of the pitch and plaza at once while the coach stays at about 12% of the viewport height (art bible target 9–12%). 23 m made the characters too small.
45. **Second Ball Boy** (playtest: one ball boy couldn't keep up). New pad `p_ballboy2` ($150, unlocks after the first hire), which adds staff `ball_boy_2`. A ball boy skips baskets another ball boy is already heading to or unloading at, and only falls back to a shared basket if nothing else needs balls, so the two split the work. Each has its own idle spot near the crate, and the second uses a different character model. Area 1 now has 21 stars.
46. **M2 Players.**
    - **Podium:** graduates queue at a podium in front of the clubhouse (one on top, three waiting in line). When the coach steps on the gold ring, a card panel offers SELL (to a fictional club) or PROMOTE (to the Academy Squad, max 5). If the squad is full, promoting sells the weakest player. If the line is full, the next graduate is auto-sold, so graduation never blocks training.
    - **Transfer value:** 55 × (OVR / 45)^2.2 × rarity, rounded to $5. Typical early values are about $55 for a common graduate and $110–165 for a rare one.
    - **Graduation bonus:** removed, because the sale replaces it. The Team Bench perk is now +25% transfer fees.
    - **Pure sim (`sim/match.ts`):** the match engine and the league. Outcomes are pre-rolled; only the Power Shot quality (0..1) shifts our chance by ±0.45, so results are deterministic and the economy bot can play matches instantly.
    - **League:** 5 divisions × 6 fictional academies, one round-robin season (5 rounds). Finishing 1st promotes you (happytime).
    - **Match Pitch:** a 5-a-side pitch on the south plaza ($100, after Cone Lane 2) with a kick-off ring. A match is available every 180 s.
    - **Squad on the pitch:** between matches, squad members do keepy-uppies on the Match Pitch.
    - **Cinematic:** a 3–5 chance highlight reel with choreographed runs and passes. The camera holds on the pitch (landscape) or follows the ball (portrait). The Power Shot meter takes Space, a click or a tap. Skip is available from the second match.
    - **Gameplay events:** the cinematic pauses the sim but keeps gameplay running. Results, podium, squad and league panels call gameplayStop. happytime fires on a record sale (not the first sale) and on promotion.
    - **Save v3:** adds the podium queue, squad, league, match timer and records. Old saves get defaults.
47. **M2 retune** (from a parameter sweep against the sim checks): Ball Boy $190 (pad moved off the crate walking route, because cash was draining into it), Match Pitch $100, Water Cooler $50, transfer base 55. Bot timeline: first sale ~1:30, first match ~2:20, first hire ~2:30. All §5.1 beats and the automation window pass.
48. **Matches are played away, reached by the Team Bus** (playtest request). The south plaza gets its decor back. The `match_pitch` unlock (ids unchanged, so saves keep it) is now the **Team Bus stop** by the gate ($85): the kick-off ring, a bench and a stop sign, with a blue team bus parked on the widened academy street. Squad members juggle at the stop between matches.
    - **The stadium:** its own island far east of the academy (x≈64–96) with an 18×9 m pitch, stands, floodlights, dugouts and a road. It is built once at load and frustum-culled, so it costs nothing while you are at the academy.
    - **The trip:** the bus pulls away (camera follows), a "Off to Sunday Park Stadium…" travel card covers the jump, the bus pulls up at the stadium, our team runs out of the door, and the match plays. After the results, a "Heading home…" card brings the camera back to the coach.
    - **Choreography:** scales with the pitch size. Skip also skips the trip.
    - **Sim:** unchanged apart from the kick-off position. Retuned the Team Bus to $85 because of the longer walk to the gate.
49. **The podium is replaced by a transfer desk in the Manager's Office** (playtest idea). The Office construction site becomes a real cutaway room south-west of the clubhouse: wood floor, low 1.3 m walls (the busy walkway runs right behind it), doorways east and south, a manager's desk with computer, tactics-board and poster decals, a shelf and plants.
    - **Flow:** graduates walk to the office and sit on a 4-seat waiting bench (a full bench auto-sells the next graduate, so training never blocks). The coach stands at the computer behind the desk to open the same SELL / PROMOTE card panel ("Transfer desk"), one graduate at a time.
    - **Data:** `AreaDef.office` (computer spot, bench seats, seat yaw) replaces `podium`. Sim and save names (`podiumQueue`, `toPodium` / `atPodium`, prompt `'podium'`) are kept for save compatibility.
    - **Later:** the M3 Office upgrades will live in this room too. Only the Gym stays as a locked teaser.
50. **M3 staff.** Staff now come in kinds: `ball_boy` (walks crate → baskets) and fixed-spot staff from `AreaDef.staffSpots`.
    - **Receptionist** ($260): signs trainees on their own at 1.6× the coach's sign time. The coach at the desk adds their own rate.
    - **Assistant Coach** per drill ($320–560, one after another): drill rep time ×0.8.
    - **Accountant** ($900): drains every cash pile into an office **safe** (12 $/s, faster for big piles), shown with coin arcs, so late game you collect in one place.
    - Ball-boy idle spots now count ball boys only.
    - Area 1 has 22 pads / 30 stars.
51. **Manager's Office upgrades** (`data/upgrades.ts`, `state.upgrades`, save v4). The office computer always opens the **Office panel** (Transfers / Coach / Staff / Drills / Academy).
    - **Upgrades:** 14 upgrades with 4–5 levels each: coach speed, carry, sign time and negotiation; ball-boy speed and carry; receptionist speed; coaching badges; drill levels (faster reps and higher fees); away-fans match cash; bus timetable.
    - **Cost and effects:** cost = base × growth^level. Effects are read through `Sim.coachSpeed() / carryCap() / signTime() / stationRepMult() / upMult()`.
    - **Objective:** "Office: buy an upgrade" appears only when the upgrade costs ≤ 50% of the next pad, so upgrades never stall the pad path.
52. **Office computer prompt.** It re-opens:
    - when a new graduate sits down while the coach is standing there;
    - 4 s after closing it while a graduate is still waiting. Without this the coach could stand at the computer with the objective pointing at it and nothing happening; the bot found this as a 10-minute stall.
    Deciding marks only an already-seated graduate as shown.
53. **Balance through minute 20 (§5.2).**
    - **New sim checks:** never > 60 s (focused) / 90 s (distracted) without a pad, upgrade or match between 3:00 and 20:00; average purchase gap in minutes 6–10 ≥ 18 s; ≥ 15 unlocks by 10:00.
    - **Upgrade prices (sweep):** base ×5, growth 1.55–1.65.
    - **Result:** 22–27 s average gaps in minutes 6–10, all pads by ~6 min, ~26 upgrades spread to ~19:50, 6 matches in 20 min.
    - **Area 2:** the Gym teaser is now the "Training Ground · Area 2 · ★30 · Coming soon" sign.
54. **M4 meta loop** (`sim/meta.ts`, save v5). Wall-clock features get `sim.now` / `sim.tz` from the host clock, so tests can skip time. "Day" means the player's **local** calendar day.
    - **Unlock levels:** Daily Reward Lv 2, Quests Lv 4, Scouting Lv 5, Daily Cup Lv 6, Hall of Fame rewards Lv 7. The first 10 minutes stay about the academy, not menus.
    - **Daily Reward:** a 7-day calendar (cash scales with level; day 7 = 5 tickets + a guaranteed Epic prospect). A missed day keeps the streak.
    - **Quests:** 3 per local day, drawn from 7 kinds, with progress hooked into the sim.
    - **Scout Tickets** are the meta currency. Scouting sends one scout at a time (Local 5 min / $400, Regional 30 min / 1 ticket, Global 8 h / 2 tickets). The prospect rides the next bus and is shown with a gold star card.
    - **Daily Cup:** one extra tie a day against a stronger, rotating fictional XI. It doesn't touch the table or the league timer. A win pays ×5 cash + 3 tickets and fires `happytime()`.
    - **Hall of Fame:** 16 slots (position × rarity) filled by graduates, with milestone rewards.
    - **Level-up chests:** 1 ticket from Lv 2, cash from Lv 4. Cash from Lv 1 sped up the opening too much (sim).
55. **Offline earnings and welcome back.**
    - **Earnings:** only with a ball boy hired (an automated academy). They pay 50% of a 60 s income average for up to 2 h, and the Office "Night Shift" upgrade adds +2 h per level. The average skips the tick after load and after rewards, so rewards don't inflate it.
    - **Welcome panel:** a single non-closable "Welcome back" panel bundles offline cash, today's daily reward and finished scouting. It shows on load for returning players and after ≥ 3 min hidden.
    - **gameplayStart:** at boot the panel delays `gameplayStart()` until Collect. New players never see it, so §2 "no menu before gameplay" still holds for the first session.
56. **Academy customisation deferred** (user request). The GDD §4.9 kit/colour cosmetics are not in M4. The day-7 reward that would have been a kit is 5 Scout Tickets.
57. **Account nudge:** a guest is asked once to log in, after 5 min of play with ≥ 70% of the stars, and only if the SDK supports accounts. The game then calls `showAuthPrompt()`.
58. **Quest cash lowered** (playtest: "quests pay too much"). They used to pay ~1 min of income (e.g. $2,400 at Lv 7). Now each quest pays about 15–25 s of income: base $200–300 × (1 + 0.4 × (level − 1)), so ~$500–850 at Lv 7. Scout Tickets are the main prize. The quest pool moved to `balance.ts`.
59. **Offline earnings lowered** (playtest: "too high"). At the bot's ~40 $/s mid-game income, 50% for up to 2 h paid ~$144k, more than the whole Area 1 economy. Now it pays **10% of the recent income rate, capped at 1 h**, so ~$14k for an hour away (≈ 6 min of active play). Night Shift adds +1 h per level, up to 4 h.
60. **Offline earnings lowered again** (playtest: "$14k still too much"). Mid-game upgrades cost $600–9,000, so one return could buy several at once. The share is now **3%**: an hour away pays ~$4.3k at mid-game (≈ one upgrade, ~2 min of active play) and ~$1.6k at Lv 4. Active play stays the main source of cash.
61. **M5 SDK audit.** The container can't fetch the SDK, so `tests/e2e/sdk.spec.ts` checks the real adapter path against a recording stand-in for `window.CrazyGames.SDK`. It covers:
    - boot order and that `gameplayStart/Stop` are idempotent;
    - panels stopping and resuming gameplay, and blur/focus doing nothing;
    - saving through `SDK.data`, monotonic completion %, `muteAudio` override and the auth reload toast;
    - a rewarded ad stopping gameplay and muting while it plays.

    `docs/SDK_CHECKLIST.md` is the manual pass with the real SDK on localhost.
62. **Ads (GDD §7, `ui/ads.ts`).**
    - **Off by default:** everything sits behind `VITE_ADS`, which stays off for Basic Launch, and no offer object exists when it's off.
    - **Rewarded placements:** Welcome back ×2 (offline cash), Daily ×2 (cash and tickets, not the prospect), Office "Get $X" (35% of the cheapest upgrade the player can't afford, −15% per use that day, at least 50%, 3 min cooldown), Results ×2 prize, and Scout "Finish now" (missions ≤ 30 min).
    - **Caps and storage:** daily caps are welcome 3, daily 1, office 5, results 5, scout 3. They are stored in the save (`meta.ads`).
    - **Midgame:** only when closing match results, never after the first match, before 5 min of play, or at a break where a rewarded ad was watched.
    - **While an ad plays:** the 'ad' blocker pauses the sim, blocks input, stops gameplay and mutes audio.
    - **Adblock:** an inline note replaces the buttons.
    - **Dead buttons:** a button that can no longer do anything (Basic Launch error, cap, adblock) removes itself.
63. **Area 2 "Training Ground" (M6).** A second plot directly south of Sunday Park, x −17…17, z 12…40, in the same `AreaDef` so the sim, nav grid and save stay one world.
    - **Before it opens:** it is visible but fenced off. Barriers sit in the gate gap, a blueprint tint covers the plot, and a padlock sign reads "Complete Sunday Park · ★n/30".
    - **Gate pad:** a $1,900 pad that needs every Sunday Park pad. Buying it builds an entrance arch, removes the barrier obstacle and widens the coach's bounds to both plots.
    - **Star bar:** shows the current area's stars, so Area 2 starts at 3/33.
    - **Size:** 21 pads, not the GDD's ~35. Each one does something; no filler.
64. **The Training Ground chore is water.** The Hydration Point is a second source next to the ball crate, and all five Area 2 drills use bottle crates instead of ball baskets.
    - **One stack kind at a time:** stepping into the other source swaps the stack (the balls go back), so the coach is never stuck holding the wrong supply.
    - **Water Carrier hires:** two of them automate it, just as ball boys do for balls. The ball-boy speed/carry upgrades apply to both.
    - **Laundry deferred:** GDD §4.4's second chore is left for later, to keep one new mechanic per area.
65. **Training Ground drills.**
    - **The five drills:** Gym (trains the weakest stat each rep), Rondo Ring (PAS), Free-Kick Wall (SHO), Agility Course (PAC) and Skills Square (DRI). Each has 2 lanes and an assistant coach, and pays 18–27 per rep.
    - **Supporting unlocks:** Physio Room (−15% rep time, like the water cooler perk) and the 7-a-side Pitch (squad 5 → 7, match cash ×1.5, the squad trains there).
    - **Office upgrades:** five more drill upgrades.
    - **Trainee routing:** once the gate is open, new trainees aim for +7 OVR instead of +4, and station choice adds a walking-distance cost so they don't commute across both plots.
    - **Character art:** no new character assets. All Area 2 props are coded kit pieces (squat rack, bench press, dumbbell rack, bottle crates, water station, rebounder, treatment bed, arch) plus existing KayKit props.
66. **Balance for M6 (bot, 40 min).** Sunday Park is finished by ~6 min, the gate opens at 7–11 min, and the Training Ground is complete at 33–36 min. There are never more than 90 s (focused) or 120 s (distracted) without a pad, upgrade or match between 20:00 and 40:00.
    - **Gate saving:** while the player saves for the gate, upgrades up to 60% of its price are recommended (50% for normal pads). Otherwise the wait for the gate was dead air.
    - **"Unaffordable" metric:** it now counts an affordable Office upgrade as a purchase (GDD §4.9 points at upgrades when no pad is affordable).
    - **Prices:** Area 2 pads cost $600–6,400.
    - **Level table:** extended to level 20.
67. **No login prompt** (user request). The one-time "log in to keep your academy safe across devices" card is gone. The game never asks players to log in.
    - **What stays:** the SDK auth listener. If a player logs in through the CrazyGames site anyway, the platform swaps in their account's save, and the game must reload it.
68. **Playtest fixes (Training Ground).**
    - **2nd Water Carrier sooner:** it now unlocks right after the Agility Course, for $2,000 (it used to come after the Skills Square). Any earlier opened a 3-minute dead spot later on in the bot.
    - **Showing the way:**
      - the guide arrow shows whenever the objective is the gate;
      - opening the gate pans the camera to the Hydration Point, with a "Training Ground open!" toast;
      - the arrow then guides the first 3 Training Ground purchases, like the Sunday Park tutorial (`objectives.guideUnlocksNewArea`).
69. **Renamed to "Kickoff Academy: Football Tycoon"** (user request). It reuses the name of the user's first CrazyGames game, "Kickoff Academy". That game never left Basic Launch, so there is no "2": a sequel number would point to a game players can't find. The subtitle carries the search words "football" and "tycoon".
    - **Changed:** `GAME_TITLE`, `game.title`, the page title, the upload zip (`kickoff-academy.zip`) and the package name.
    - **Kept on purpose:** the save keys (`wk_` prefix), so existing progress stays, and the "Wonderkid" rarity tier.
70. **Tutorial: never "save up" with no income** (playtest: "told to unlock the Dribble Cones without the money; new players won't know where to go").
    - **Meet your first player:** after the goal, the objective is the sign-up desk ("Meet your first player at the desk", then "Sign Leo"), while the bus brings the first player.
    - **Collect training fees:** until the first Ball Boy, an objective with nothing to buy points at the busiest drill's fee pile instead of the pad it can't afford. That includes the first player still changing, whose fees land at the first drill.
    - **Balls before the first rep:** after the first signing and before the first ball delivery, the objective is grab → bring balls.
    - **Starting cash unchanged ($40):** raising it to $50 sped the opening past the §5.2 targets.
71. **Economy sim: dead air judged over 10 seeds.** The 60 s / 90 s "never without a purchase or match" checks and the first-automation window failed on 2–3 of 10 seeds in every version. They passed only because the three fixed seeds happened to land well; one bus arriving 2 s later shifts the whole run. These checks now run 10 seeds each:
    - **Focused bot:** median dead air ≤ 60 s (3–20 min) and ≤ 90 s (20–40 min), worst run ≤ 75 s and ≤ 110 s.
    - **Distracted bot:** median ≤ 90 s and ≤ 120 s, worst ≤ 120 s and ≤ 140 s.
    - **First automation:** median 2:15–4:00 (focused) or ≤ 5:00 (distracted).

    The opening-beat checks still run per seed.
72. **Guide = a fixed tutorial route, then hidden; it comes back only when the player is lost** (playtest: "tasks change too often from grab balls to grab money to sign; a bit stupid"). This replaces "the best action, re-picked every 0.25 s".
    - **Routes** (`sim/tutorial.ts`): always the same steps, done in order.
      - Sunday Park: collect cash → ball crate → goal → meet/sign Leo → grab balls → bring balls → collect training fees → Dribble Cones.
      - Training Ground, once the gate appears: gate → Hydration Point → Gym → bring water.
      - Steps are stored as `flags['tut:*']`; old saves skip what they've already done.
    - **When it shows** (`sim/guide.ts`): after a route, the pill and arrow hide. They return when the coach stands still for 8 s, or nothing was bought, signed, delivered or collected for 20 s (was 45 s; lowered after playtest). The hint then stays put (re-picked at most every 8 s) and hides on the next bit of progress.
    - **Unchanged underneath:** `Sim.objective` (the best action) still exists. The bot uses it, and the "lost" hint shows it.
    - **Pad affordability matches the screen:** whole dollars of cash (rounded down) against the pad's price (rounded up). $44.50 against a $44.40 remainder showed "$44 / $45" but counted as affordable.
73. **Playgama build = the same game with a different portal adapter, chosen at build time** (`VITE_PLATFORM=playgama`, `.env.playgama`, `npm run zip:playgama` → `kickoff-academy-playgama.zip`).
    - **SDK tag:** `index.html` has a `%PLATFORM_SDK%` placeholder. The Vite plugin puts in the CrazyGames v3 script (default) or Playgama Bridge v2 (`bridge.playgama.com/v2/stable`). Each build loads only its own portal's script, so the "no runtime network except the SDK" rule still holds.
    - **Adapter** (`platform/playgama.ts`), wrapping `window.bridge`:
      - **Loading:** progress 0→100, then `game_ready` on the first controllable frame.
      - **Gameplay:** `gameplay_started` / `gameplay_stopped` from the same idempotent state machine.
      - **Saves:** Bridge storage, preloaded once at boot because saves are read synchronously. ~~Every write is also mirrored to localStorage.~~ No longer: see §97.
      - **Audio and pause:** `audio_state_changed` → mute. `pause_state_changed` → a `platform` blocker: sim paused, input off, gameplay stopped, audio muted.
      - **Ads:** the ad state events. A rewarded ad pays only after `rewarded` + `closed`. `failed` counts as unfilled, and an ad that hangs for 90 s counts as failed.
    - **Fallback:** if the Bridge is missing, blocked, or doesn't initialise in time, the game runs on the mock (local saves, no ads). No soft-lock.
    - **`playgama-bridge-config.json`** is emitted only into the Playgama build:
      - no Bridge loading logo (no splash, §2);
      - no Bridge analytics;
      - no built-in ad-error popup (we show our own toast);
      - no cross-promo.
    - **Ads on, every planned placement:**
      - rewarded: Office "Get $X", daily ×2, welcome-back ×2, ×2 match cash, "finish scouting now" (missions ≤ 30 min);
      - interstitial: at the match break, after 5 min of play and never after the first match.

      The caps and cooldowns from GDD §7 / `BALANCE.ads` apply. `VITE_AD_PLACEMENTS` (comma list) can narrow this per build; unset means every placement. The first cut allowed only results, scout and midgame; the user then asked for all of them. The CrazyGames build is unchanged (ads off for Basic Launch).
74. **Cash ads are uncapped** (user, for revenue): welcome-back ×2, Office "Get $X" and ×2 match cash have no daily cap. The Office ad also has no cooldown.
    - The Office amount still shrinks with each use that day, down to a floor of 50%, so chained ads can't buy a whole area.
    - Still capped: daily ×2 (1 a day, one calendar claim anyway) and scout skip (3 a day). The interstitial keeps its play-time rules.
75. **M7: Area 3 "Youth Stadium"** is a third plot (moved west of Sunday Park, see 79), behind a $6,000 gate that needs every Training Ground pad.
    - **New chore: training bibs.** The coach grabs them at the Kit Room and carries them to four new drills:
      - Crossing Zone (PAS);
      - Heading Pendulums (SHO);
      - Juggling Circle (DRI);
      - Reaction Lights (PAC).

      Two Kit Managers can take the chore over; the first comes as the 5th pad, like the Water Carrier. Each drill also gets an assistant coach and a drill upgrade.
    - **Facilities:**
      - Tactics Room: +2 to every stat of each graduate.
      - Analysis Lab: +4 to the team's match strength.
      - Fan Shop: $6/s on its own pile, +50% per stand, plus the "Matchday Merch" upgrade.
      - Youth Stadium: the squad becomes 11-a-side, and match cash goes ×2.5 (was ×1.5 with the 7-a-side pitch).
      - Main stand and side stands: +0.3 match cash each.
      - Floodlights: +0.2 match cash.
    - **Matches stay away games** (bus trip). The Youth Stadium is where the squad trains, and it pays through the match multiplier. Playing home matches there would mean a second match-camera setup; left for later.
    - **Pacing** (bot, 85 min runs):
      - The gate opens at about 37–40 min.
      - Area 3 is complete at about 70–74 min.
      - Dead air from 40 to 70 min: median about 100 s, worst about 110 s.

      New sim checks cover all three. `npm run sim` now runs 85 minutes (about 3.5 min wall clock).
    - **Code:** `AreaDef.expansions[]` replaces the single `expansion`. Each supply's runner comes from `RUNNER` / `runnerSupply` (ball → ball boy, water → water carrier, bib → kit manager). Area 3 data lives in `data/areas/area3.ts`.
76. **The guide sends you to an affordable pad before the office.** "A graduate waits in the office" now ranks after "an affordable pad".
    - **Why:** in Area 3 the office is about 45 m away. Every new graduate pulled the coach (and the bot) back across the map, and affordable pads went unbought for minutes; distracted-bot dead air was up to 290 s.
    - **Why it's safe:** graduates wait on the office bench, and when it's full they are auto-sold, so nothing blocks.
    - **Effect:** dead air dropped in all three areas.
77. **Performance for a fully built academy.**
    - **Before:** about 160 draw calls and 400–650k triangles in Area 3.
    - **After:** about 85–110 draw calls and 160–245k triangles at steady state, with all pads bought and about 20 trainees.
    - **What changed:**
      - Each plot builds its own stretch of street. Before, the street sat in Area 1's merged mesh and made it span the whole map, so it was never culled.
      - Each plot's ground mesh is hidden when the camera focus is more than 30 m south or 20 m north of it. The camera sees about 20 m north even in portrait.
      - Characters, whose skinned meshes skip frustum culling, are hidden outside the same window and 26 m sideways.
      - Off-screen characters animate at 8 Hz.
      - Stand seats and folded bibs are plain boxes (12 triangles) instead of rounded boxes (300).
      - Area 2 and 3 ground meshes don't cast shadows; their props have AO blobs.
78. **Squad panel says "the best {n} play"** using the real squad size (it said 5 even with 7- and 11-a-side).
79. **The Youth Stadium is west of Sunday Park; its gate is a few metres from the Manager's Office** (playtest: "you have to walk a long way to get to the area").
    - **Before:** the walk from the office to the old gate south of the Training Ground was about 45 m. **Now:** about 6 m.
    - **Layout:** the plot is still drawn in its design frame and placed by `AREA3_OFFSET`. Its walkway runs along the east hedge, which is now the shared border, and the gate is a gap in Sunday Park's west curb.
    - **Bounds:** the coach's bounds are the box around all open plots. The empty corner south of the Youth Stadium is an obstacle.
    - **Pacing:** Area 3 is done at about 68–72 min (was 70–74). Dead air from 40 to 70 min is about 85–95 s median.
80. **First-minute fixes after day-one data** (CrazyGames desktop: gameplay conversion 54%, bottom 20%; CrazyGames counts a player as converted after 1 minute of play).
    - **Coach visible from the start:** the coach used to spawn behind the tactics board, hidden from the camera. They now spawn in the open, facing the camera, 2 m from the first cash pile.
    - **Keyboard focus:** browsers don't let a cross-origin iframe take the keyboard until the player clicks it, so a first-frame `window.focus()` alone isn't enough (the user saw this on their previous game). The game still asks for focus, but while it doesn't have it (`document.hasFocus()` false, desktop), the movement hint reads "Click the game, then WASD (or hold mouse)". Hold-mouse works without focus. Tested with the game in a cross-origin iframe whose parent page holds focus.
    - **Funnel analytics, on Playgama only:**
      - Each tutorial step fires `tut_<step>` with the time it happened.
      - Existing events (first frame, minute marks, firsts) go to the Bridge analytics module, the only analytics allowed there; `sendAnalyticsEvents` is on.
      - CrazyGames gets no analytics events: no third parties.
81. **Bold cover style** (`compose-cover.ts --bold` → `store/bold/`), made for the store grid where a cover is about 300 px wide.
    - **Changes:** tighter crop (characters about 40% bigger), chunky yellow logo with a thick outline and 3D drop, red "FOOTBALL TYCOON" badge, +25% saturation and a vignette. Day-one CTR was 1.1%, bottom 20%.
    - **New art:** a close-up key art (coach with a golden wonderkid card) is the next step.
82. **Feature intros in the tutorial route.** Optional steps appear once, when they first matter, and never block the route while not ready.
    - **First graduate waiting:** "Office: sell {name} or add to your squad".
    - **First affordable upgrade:** "Office: buy upgrades to earn more".
    - **First match ready:** "Kick-off spot: play your first match".
    - **Cash in the safe:** "Collect the safe: your accountant's cash".
    - **Related fixes:**
      - The task pill wraps to two lines instead of cutting the text off.
      - The guide arrow's off-screen check uses its real height, so a target under the top HUD bar gets the edge pointer.

## 83. Tap / click anything to see what it does

- **What it does:** a quick tap or click on a built station, the sign-up desk, the ball crate, the hydration station, the Kit Room, the reception chairs, the kick-off spot, the office computer, the lockers or the safe shows a small card explaining it. A station's card names the stat it trains and the supply it needs.
- **What counts as a tap:** released within 280 ms and moved less than 12 px. Anything longer or further is still movement, so the joystick and click-to-move are unchanged.
- **Gameplay keeps running:** the card ignores pointer events and hides itself after about 5 s, or when you tap empty ground.
- **Matching:** the tap goes to the nearest object on screen within max(48 px, 10 % of the short side).
- **Not shown:** nothing while a panel is open.
- **Analytics:** `info_tap` is sent once.

## 84. A faster first minute (mobile conversion was 29 %)

- **Why:** on CrazyGames, mobile players who stay past the first minute play over 11 minutes, but 71 % leave before it. Desktop players drop off too, at 43 %.
- **The slow part:** the first player's walk. They got off the bus and walked about 50 m (bus → chairs → desk → lockers → pitch) before the first fee, so the first rep came at 0:27.
- **The first player is already waiting:** when the Shooting Goal is built, Leo is already sitting in reception (no bus walk). The bus still brings the next players.
- **Opening boost:** `BALANCE.opening` applies for the first 50 s of play, then fades over 20 s:
  - trainees walk 1.5× faster;
  - signing takes half as long;
  - changing takes 40 % as long.
  
  Cash, rep speed and bus timing are unchanged, so the economy stays the same. It's keyed to total play time, so returning players never get it.
- **It applies on every device.** Desktop conversion is also in the bottom 20 %, and one opening keeps the economy bot meaningful.
- **Result (economy bot):**
  - first player signed: 0:17 → 0:09;
  - first rep: 0:27 → 0:15;
  - Dribble Cones: 0:28 → 0:18.
- **Knock-on fix:** the faster start shifted the saving phase before the Training Ground gate, which left a 64 s stretch with nothing to buy. The Academy Bus upgrade now starts at $800 (was $1000) to fill it.

## 85. Store covers v3 from illustrated key art

- **Why:** CTR stayed at 0.8 % with the bold covers, which were made from in-game renders. Those look busy and flat at thumbnail size.
- **The art:** the new key art is a painted 16:9 illustration made with an image AI from our brief. It shows one big coach face pointing at the viewer, a cash stack, and the academy behind.
- **New mode:** `compose-cover.ts --wide` writes the covers to `store/v3/`.
  - The landscape cover shows the whole image, with the logo in the sky on the right.
  - The square and portrait covers are strips through the coach. The art is pushed down and the sky continued above it, so the logo sits at the top without covering the face, the pointing hand or the cash.

## 86. One straight opening line for the first ~5 minutes

- **Why:** Playgama telemetry (30 days, 1,087 sessions; see `docs/TUTORIAL_PLAN.md`). The scripted first minute lost about 4 % of players per step and 83 % finished it. The old route ended after the Dribble Cones and the guide hid. A third of the players who got that far quit within the next 2–3 minutes, mostly before buying anything else. The first match came at a median of 8 minutes and 57 % of players never saw one.
- **The line** (`sim/tutorial.ts`, the steps marked `core`), numbered in the objective pill ("9/16"):
  - core loop: cash → Ball Crate → Shooting Goal → sign Leo → balls → fees → Dribble Cones (unchanged);
  - Waiting Bench → Shooting Lane 2 → Team Bench → Passing Wall → Cone Lane 2 → Team Bus → **first match** → **Ball Boy** (first automation);
  - after the Ball Boy, a gold toast says "the academy is yours". From then on the guide only appears when the player looks lost, as before.
- **The first graduate cuts in** wherever they happen in the line (optional step): the office is explained at the moment of the first big payout.
- **Never "wait":** while a build is unaffordable, the step shows the quickest way to earn the rest (`earnObjective`): cash on the ground that covers it → a graduate to sell → a drill out of balls → a player to sign → a basket to top up → a decent pile. It falls back to "Save up" only when there's nothing to do.
- **No flicker:** an earn hint stays at least `objectives.earnHoldSec` (1.5 s) before a better one replaces it. It is never held back over the build itself, the next step, or "bring" once the coach has the supplies.
- **Upgrades are left out on purpose.** The office upgrade intro comes after the line, unchanged.
- **Analytics:** `tutorialStep` now carries `live`. Old saves catching up on steps added later don't send `tut_*` events or show the toast, so the funnel only counts new players.
- **Pacing (route harness, Sunday Park):** the line ends at 1:46–1:58 for a perfect player and 3:06–3:49 for a distracted one (35–50 % efficiency). Real players were about 3.5× slower than the perfect bot through the old first minute, so we expect about 5–6 minutes. The economy bot follows the always-on objective, not the guide, so its checks are unchanged.
- **Portrait pill fix:** the centred pill could only wrap in half the screen width ("Unlock Waiting…"). It is now `width: max-content`, capped at 88vw.
- **What to watch on Playgama:** `tut_cones → tut_match` (was 52 %), `minute_3 / minute_1` users (was 73 %), median session (was 4.6 min).

## 87. Performance telemetry, early analytics and a late Playgama Bridge

- **Why:** Playgama had no frame-rate data for us (`performance_sample` was never sent). Also, 9 % of sessions (1,080 → 982) were lost between Bridge init and `sdk_ready`, and we couldn't see why:
  - our `boot` event was sent before analytics was connected, so it never arrived;
  - a Bridge slower than 2.5 s left the whole session on the mock: no analytics, ads or cloud save.
- **`performance_sample`** (`core/perf.ts`, following the Playgama telemetry guide):
  - one aggregate about every 30 s of visible gameplay, built from a preallocated ring buffer (no per-frame allocation);
  - fields: `target_fps` (60, or 30 once the watchdog caps), `quality_tier`, `build_version`, FPS avg/p10, frame time p50/p95/p99/max, and frames over 50/100/250/500/1000 ms;
  - optional fields where supported: long tasks, JS heap, error and rejection counts, WebGL context losses;
  - left out: open panels, ads, portal pause and hidden tabs. The sampler resets when the loop restarts, and a gap over 5 s is never counted as a frame;
  - a partial window (at least 5 s of play) is sent on hide/pagehide, so short sessions report too.
- **Early analytics:** events tracked before the platform exists are queued (up to 20) and sent once the sink is set. `boot` now arrives with `ms` (JS running since page start), and `sdk_ready` also carries `ms`.
- **Late Bridge:** the game still starts on the mock after 2.5 s (gameplay budget), but keeps waiting for the Bridge. When it arrives and the saves have been read (within 10 s), `Platform.upgrade` switches to it mid-session:
  - replays `game_ready` / `gameplay_started`, completion, context and the pause / mute / auth listeners;
  - re-enables ads and sends the analytics held meanwhile (up to 60);
  - hands the save over by `lastSeen`: ours is pushed if newer; if the Bridge's is newer, the game reloads it through the auth-change path (toast);
  - sends `sdk_late` {kind, ms, save_replaced};
  - if the Bridge never comes, the held events are dropped.
  
  CrazyGames is unchanged.
- **What to read on Playgama:** `boot` sessions vs `sdk_ready` vs `first_frame` (where loading drops off), `sdk_late` volume, and `performance_sample` by quality tier once there are 30+ sessions.

## 88. Long-session memory and frame-time fixes (build 0.7.0 telemetry)

- **Why:** Playgama `performance_sample` data for 0.7.0 (155 sessions) showed `memory_used_mb` p99 964 MB / max 1,126 MB, growing with session length. It also showed near-frozen 30 s windows (`long_task_total_ms` p99 28.6 s), and 65 % of sessions were stepped down to the Low tier.
- **How it was measured:** `npm run build:e2e`, then a bot-driven Playwright session through Area 3 (the `installBot` / `driveBot` helpers in `tests/e2e/helpers.ts`). The bot follows `sim.objective`, decides office prompts, continues results and skips matches. Every simulated minute it logged `usedJSHeapSize` after a forced GC, `renderer.info.memory` and `renderer.info.programs`. Heap snapshots at minutes 15 and 65 were diffed, and allocations were sampled with the CDP sampling heap profiler, including objects already collected by GC.
- **Found 1: bone textures never freed.** Every `Character` is a `skeletonClone` with its own `Skeleton`, and three.js gives each skeleton a bone `DataTexture` on its first draw. Trainees who left, squad figures and both match line-ups were only removed from the scene, so `renderer.info.memory.textures` grew with every character ever spawned. It reached 1,128 after 70 simulated minutes, with about 50 characters alive. **Fix:** `Character.dispose()` stops the mixer, uncaches its root and disposes the skeletons. All four removal sites call it. Geometries and kit materials stay shared.
- **Found 2: the program cache key was rebuilt for every net, every frame.** three.js draws a transparent `DoubleSide` material as a back pass plus a front pass, and sets `needsUpdate` for each pass. The goal nets (and pad / area blueprint ghosts) did this every frame. So every draw re-ran `WebGLPrograms.getParameters` plus the ~100-entry cache-key `join`, about 50 KB of garbage per frame in a full academy. **Fix:** `forceSinglePass: true` on those three materials. Nets are alpha-tested and ghosts are faint, so the two-pass ordering bought nothing visible, and their draw calls halve.
- **Also:** skinned characters and shadow-casting InstancedMeshes get their own shadow depth materials (`src/view/depth.ts`) instead of sharing three's single `MeshDepthMaterial`. `LabelLayer` now writes display, opacity and transform only when they change.
- **Result (70 simulated minutes, same seed):**

  | | before | after |
  |---|---|---|
  | `renderer.info.memory.textures` | 33 → 1,128 (linear) | 33 → 65–80 (tracks live characters) |
  | shader programs | 33 | 30 |
  | garbage per frame, late game | 153 KB (9 MB/s at 60 FPS) | 95 KB |

  JS heap after GC was 30 → 73 MB in both runs. It grows only while content is being built and is flat once Area 3 is complete. Geometries likewise follow content: one merged mesh per built object.
- **Not reproduced:** a JS heap of hundreds of MB. With a forced GC the sim state and the view stay bounded. The JS cost of the bone-texture leak is small; its cost is GPU memory. In the field, the leaked GPU memory and the garbage rate explain the long tasks and tier drops better than a large retained heap. The garbage rate also inflates `usedJSHeapSize`, which is sampled without a GC. Check the next build's `memory_used_mb` against session length before assuming the heap tail is gone. `performance.memory` covers the whole renderer process, which can include the portal page's own heap.
- **Regression guard:** `tests/e2e/long-session.spec.ts`. With everything built, it runs the bot for 1 simulated minute of warm-up plus 2.5 more (about 2 min of wall time). It then asserts:
  - textures may grow only with live characters;
  - geometries and programs stay flat;
  - heap growth after GC stays under 6 MB.

  Against the old code it fails: textures +53 against a limit of 24.
- **Pre-existing e2e failures (not from this change):** on the pre-installed Chromium (1243, SwiftShader), every test that asserts a clean console fails. The cause is a driver performance warning, `GPU stall due to ReadPixels`, from the boot-time icon atlas. Separately, `meta.spec.ts` › rewarded ads throws `Cannot set properties of undefined (setting 'adsDisabled')`. Both also fail on `e6a95fd`. On 0.7.0, `smoke.spec.ts` › "WASD reaches the first cash and first pad" also fails, with 0 stars where it expects 1; the cause is not yet investigated. It fails the same way on `00fac7d`.

## 89. ×2 match cash is the main button on the results screen

- **Why:** in the week after 0.7.0, players watched 0.17 rewarded ads per session; Playgama's benchmark is 3–5, with 30–40 % of players tapping. Rewarded ads are opt-in, so they raise revenue without the playtime risk of more interstitials. The ×2 match-cash offer sat between the MVP card and two equally loud buttons.
- **Change:** when the offer is available, the ×2 button sits right under the prize. It's bigger (76 px), pulses gently (no animation under `prefers-reduced-motion`), and says "Watch a short ad" under the reward (Playgama rule 2.2.1). League table and Continue become neutral; Continue turns blue again once the ad is done, or when there's no offer (adblock note, no cash, ads off). Continue carries a stable `results-continue` class for the e2e tests.
- **What to watch:** `advertisement_rewarded_opened` per session (was 0.17) and still-playing-at-10-minutes (should stay at least 41 %).

## 90. 0.7.3: the phone HUD cleanup, build_version on every event, steady gate line (ported from the 0.8.x line)

- **Context:** a parallel line of work (0.8.0–0.8.8, branch `claude/tender-ritchie-74zssr`) split off before 0.7.0. It reworked the tutorial several times and was never published. 0.7.2's own opening line went live on Nov 22. Its first two days (48 sessions, 31 new players; too few to be sure) look clearly better than before: 39 % of sessions reach minute 10 (was 29 %), the median session is 11.5 min (was 4.6), and 65 % of new players reach a match (was about 40 %). So 0.7.3 keeps 0.7.2's tutorial and economy untouched and takes only what doesn't change the game's pace, so the tutorial can still be judged.
  - The 0.8.x commits are kept in this branch's history through a merge that keeps 0.7.2's files (`git merge -s ours`).
- **Ported:**
  1. **Phone HUD** (`ui/compact.ts`: portrait ≤ 760 px wide or landscape ≤ 460 px tall):
     - Toasts that arrive within 1.2 s share one card, one line each, up to 3 lines. Phones show one card at a time, the rest wait, and anything older than 5 s is dropped.
     - Side buttons are icon only (52 px). The Hall of Fame uses the star icon, not a second trophy.
     - The full star bar hides.
     - A pad's perk line shows only within 3.5 m of the coach, "+1 PAC" pops within 6 m, idle rating badges within 7 m.
     - No half-cut labels at the side edges and none under the top HUD band (desktop dims those, as before). This is merged into 0.7.2's per-label style cache: widths are measured only when a label's content length changes.
     - The meta side buttons (Daily, Quests, Scout, Cup, Hall of Fame, League, Squad, tickets) appear once the tutorial line is done (`tut:ballboy`). The Scout badge shows only when a mission can start.
  2. **`build_version` on every analytics event** (0.7.2 had it only on `performance_sample`), so releases can be compared by build, not by date.
  3. **Area gates keep one line:** "Open the Training Ground Gate" instead of flipping between "Save up" and "Unlock" while paying in.
  4. **Economy bot:** a purchase in the same tick counts as affordable (the check ran after the purchase and reported dead stretches that weren't there).
- **Not ported (for now):**
  - Faster early matches (100 s for the first 5, then 150 s): a pace change. A candidate for 0.7.4, once 0.7.2's tutorial has a week of data.
  - The free first upgrade: 0.7.2's line already teaches the upgrade, and 16 of the 20 players who finished it bought one.
  - The 0.8.x tutorial routes.
- **Tests:** the e2e tests that open meta panels set `tut:ballboy`. A real-input playthrough at 390×844 (arrow keys only) went through 0.7.2's whole line with the cleaned-up HUD.
- **Build:** `BUILD` 0.7.3.

## 91. 0.7.4 = 0.7.3 with a new version number, for YouTube review

- 0.7.3 went live in the Playgama catalog through the direct update. That route skips moderation, so it never reaches YouTube, and afterwards the console refuses a review submit of the same build ("Nothing has changed since the last submitted version").
- 0.7.4 is the same game with `BUILD` raised, so it counts as a change and can be submitted for review (YouTube included) from the console.
- For builds that should reach YouTube: submit them for review instead of using the Playgama-only direct update.

## 92. 0.7.5: Playgama review notes on 0.7.4 (HUD overlap after resizing, scrollbars)

- **The notes:** "menu elements start overlapping when the screen is resized" (a desktop window narrowed to about 257×443) and "avoid vertical scrollbars inside the game" (the settings panel in a short landscape window, about 668×382).
- **Reproduced** with a layout audit at 15 window sizes (257×443 to 1280×720; HUD boxes, world labels and panel overflow) and a window shrunk mid-game:
  - The settings panel needed 454 px but got 296–426 px in every short window and at very narrow portrait sizes, so it scrolled. At 257 px wide the Graphics row also ran off the right edge.
  - In narrow portrait windows the cash icon touched the level ring, and on common phone sizes (360–414 wide) the "LVL" tag overlapped the star icon by 5–6 px.
  - The guide's edge pointer sat on the star bar and the objective pill.
  - World labels slid under the pill: they were hidden by their anchor point against a fixed 175 / 80 px band, but they grow upwards from that point.
- **Fixes:**
  - **Settings:**
    - Two columns in a short landscape window.
    - The portrait bottom sheet may use the height it needs.
    - Rows are tighter and may wrap (label above its buttons) below 340 px.
    - "Vibration" only shows on touch devices (desktop Chrome has `navigator.vibrate` too).
  - **Panels never show a scrollbar** (`scrollbar-width: none`). Content still scrolls by wheel or touch if it ever doesn't fit.
  - **Top HUD band measured, not guessed:** `Hud.bandBottom()` (the corner widgets, star bar and pill, using layout boxes so the pill's pop-in animation can't shorten it) is re-measured every 0.5 s and on resize. World labels reaching into it by their top are hidden on phones (dimmed on desktop, as before). The edge pointer stays below it, and toasts sit just under it.
  - **Below 340 px wide** (a desktop window made thin; no phone is that narrow): a smaller avatar badge, cash text and star, and the ticket counter goes under the cash. All buttons stay at least 48 px.
  - **Portrait phones:** a slightly smaller star and the star bar 4 px lower. **Everywhere:** the objective pill sits a little lower, clearing the cash icon.
- **Tests:** e2e `layout after resizing / settings without scrollbars`: a 1280×720 window shrunk to 257×443 mid-game, and the settings panel at 257×443, 568×320, 668×382 and 844×390 (no vertical or horizontal overflow, every button inside the window). All five fail on 0.7.4 and pass on 0.7.5. The audit at all 15 sizes now reports no overlaps and no scrolling.
- **Build:** `BUILD` 0.7.5. Submit it for review in the console (YouTube included), not through the Playgama-only direct update (§91).

## 93. 0.7.6: phones keep the tags of things to buy

- **Why:** Playgama funnel by `build_version` (Nov 24–28). After the Dribble Cones, the share of new players who also build the Waiting Bench:
  - 0.7.0: 82 %
  - 0.7.2: 88 %
  - 0.7.3: 81 %
  - **0.7.5: 68 %** (51 of 75)

  New players reaching the first match fell to 39 %, from 54 % on 0.7.0 and 56 % on 0.7.3. Traffic also changed in the same days: more new players and more desktops. So not all of the drop has to come from the build.
- **Screenshot check** (bot following the guide, fresh academy, 0.7.2 vs 0.7.5, at 390×844, 844×390 and 1280×720, both when the Cones are built and when the guide says "Unlock Waiting Bench"):
  - **Unchanged:** the guide is identical, the Waiting Bench is off-screen with the same edge arrow, and the economy timing is the same.
  - **Changed on phones in 0.7.5:** price tags of other buys vanished. On 844×390 the Shooting Lane 2 and Team Bench tags were gone: the top band grew from 80 to 110 px, and since 0.7.3 a label reaching into it is hidden on phones. On 390×844, tags touching a side edge vanished instead of showing half.
  - **Result:** the step players leave is guided as before, but the screen shows fewer things to buy.
- **Change:** `LabelLayer.place(..., keep)`. The labels a player acts on keep showing on phones: pad price tags, basket supply counts and area gate signs. Under the HUD band they are dimmed (0.25), as on desktop. At a side edge they show cut off, as in 0.7.2. Everything else (rating badges, bubbles, perk lines) keeps the 0.7.3 phone rules. Desktop is unchanged.
- **Tests:** e2e `phones keep the tags of things to buy` (844×390 and 390×844): a `keep` label under the band is dimmed, not hidden, and stays shown when wider than the screen; a normal label is still hidden. Both fail on 0.7.5 and pass on 0.7.6.
- **Pre-existing e2e failures on this machine**, the same on 0.7.5:
  - area2, area3, info (all three projects);
  - the `meta` rewarded ad test and the `sdk` event map;
  - smoke WASD (0 stars, 3 of 3 runs on both builds);
  - the mobile touch-joystick test.

  The two other `meta` tests failed on the 0.7.5 baseline run and passed on 0.7.6.
- **What to watch:** Cones → Waiting Bench (aim: back to at least 80 %) and Cones → first match, by `build_version`.
- **Build:** `BUILD` 0.7.6. Submit it for review in the console (§91).

## 94. 0.7.7: the first match right after the Waiting Bench, quicker early matches

- **Why:** Playgama funnel by build (Nov 24–30):
  - 0.7.6 brought Cones → Waiting Bench back to 79 %;
  - but only 70 % of new players who build the bench go on to play a first match (0.7.5: 71 %, 0.7.3: 80 %);
  - 10-minute retention is flat at 25–28 % on 0.7.3, 0.7.5 and 0.7.6;
  - on 0.7.0, 69 % of the players who reached the Cones played a match. Now it's 50–56 %.

  The first match sat five builds after the bench (lane, bench, wall, cone lane, bus).
- **Change** (taken from the unpublished 0.8.x line, §90 "not ported", and narrowed to the bench):
  - The Team Bus pad (`p_match`, $85) needs only the Dribble Cones (was Cone Lane 2).
  - The tutorial line is now Cones → Waiting Bench → **Team Bus → first match** → Shooting Lane 2 → Team Bench → Passing Wall → Cone Lane 2 → Ball Boy. The bench stays first because it's cheap ($30) and adds waiting seats, so fees keep coming in while the player saves for the bus.
  - The gap after each of the first 5 matches is `match.earlyInterval` 100 s. After that it's `match.interval` 150 s (was 180 s).
- **Result:**
  - Real build, guided bot at 390×844: bench at 0:39, Team Bus at 1:04, kick-off at 1:06. The rest of the line ends at 1:47, as before (§86).
  - Unit test (guided bot): first match at 0:59.
  - The tutorial step count is unchanged (16), and `tut_*` event names are unchanged, so the funnel stays comparable by `build_version`.
- **Economy bot:** all checks pass after one change. Match cash comes in more often early, so in one of the ten focused runs the Training Ground opened at 5:53 (was 10:29); the other runs barely moved. The focused-bot floor for that check is now 5:30 (was 7:00), the same as 0.8.x did. Only about 1 in 4 real sessions reaches minute 10. The distracted bot's range (7:00–18:00) is unchanged.
- **Tests:**
  - Unit `the first match comes right after the Waiting Bench` (order, and first match under 150 s).
  - m2 `the gap between matches widens after the early ones`.
  - The guide test bot now steers to the first path waypoint it hasn't reached. On the new route it came to the Team Bench from Shooting Lane 2, and skipping a waypoint cut a corner into an obstacle; the game itself was fine.
  - e2e: the same 10 pre-existing failures as 0.7.6 (§93), and nothing new.
- **What to watch:** Waiting Bench → first match (aim: 80 %+), new players reaching a first match (0.7.6: 43 %), still playing at 10 minutes (0.7.6: 25 %), interstitials per session.
- **Build:** `BUILD` 0.7.7. It also serves as the version bump YouTube review needs after 0.7.6's direct update (§91).

## 95. 0.7.7: toasts stay at the top beside a corner objective pill

- **Why:** On YouTube Playables (an iPad in landscape, a game window of about 956×498), "Academy level 4!" and "Daily Quests unlocked!" showed in the middle of the screen and covered the play. Toasts were placed below the whole top HUD band. That band includes the objective pill, which sits in the top-right corner on landscape screens. On short windows "below the pill" is mid-screen.
- **Change:** `Hud.placeToasts()` replaces `placeBelowBand(y)`. Only widgets in the toasts' column push them down: the star bar, and the objective pill when it is centred (portrait phones). A widget beside the middle narrows the toast column instead, as long as the column stays at least 280 px (`TOAST_MIN_HALF`), with 8 px clearance. `bandBottom()` (the world-label reserve) is unchanged.
- **Result** (top of the toasts, with the "Collect cash" pill showing):

  | Size | Before | After |
  |---|---|---|
  | 956×498 | 110 px | 40 px |
  | 844×390 | 108 px | 39 px |
  | 800×450 | 108 px | 39 px |
  | 1280×720 | — | 50 px, directly under the star bar |
  | 390×844 | 183 px | 183 px, unchanged, still below the centred pill |
- **Tests:** check, test, sim and size pass. e2e: 9 failures, all on the §93 list of failures that were already there. Nothing new, and the HUD-overlap layout tests pass.

## 96. Rewarded ads on YouTube Playables (via Playgama Bridge)
- **Bug:** rewarded ads always failed on YouTube. Bridge passes the rewarded placement straight to `ytgame.ads.requestRewardedAd(id)`, and we called `showRewarded()` without one, so YouTube got no reward id and the ad failed (toast "ad unavailable").
- **Fix:** every rewarded ad now names its placement (`welcome`, `daily`, `office`, `results`, `scout`), with `reward` as the fallback in code and as `advertisement.rewarded.placementFallback` in `playgama-bridge-config.json`.
- **Also:** the config key for Bridge's ad error popup is `useAdvertisementErrorPopup` (we had `useBuiltInErrorPopup`, which Bridge ignores). It is off, so a failed ad reports `failed` to us right away instead of Bridge's own popup.

## 97. Lagged and Xiaomi readiness (Playgama Bridge)
- **Saves:** the Playgama build saves only through Bridge storage, with an in-memory cache for the session. Playgama rule 3.2.1 forbids the game's own localStorage, so the mirror copy is gone. Bridge falls back to local storage by itself.
- **Language:** on Playgama the language comes only from the Bridge, never from `navigator.language` (rule 3.4.2).
- **Ads that never open:** Xiaomi's ad break API reports nothing for `notReady`, `timeout` or `error`, so the game sat behind the ad overlay for the full 90 s. An ad that hasn't opened within 8 s now counts as unfilled.

## 98. 0.7.8: one build with all the fixes

- **Why:** The archives from Dec 16 and 17 (`yt-rewarded-fix`, `lagged-xiaomi-fixes`) were built from the Nov 19 line, not from 0.7.6/0.7.7. The Playgama catalog has served that build since Dec 17. It lost:
  - everything from 0.7.1–0.7.7: long-session leak fixes, the review layout fixes, phone buy tags, the first match after the Waiting Bench with quicker early matches, and toasts at the top;
  - `build_version` on events (the new sessions report none).
- **Change:** 0.7.7 plus §96 (YouTube rewarded placement ids) and §97 (Bridge-only saves and language, and giving up on ads that never open). `BUILD` 0.7.8.
- **Tests:** check, test (103), sim and size pass. e2e: 10 failures, all on the §93 list. Nothing new.
- **What to watch:** interstitials per session that reaches 5 minutes (Dec 4–12: 2.8; Dec 13–18: 1.4), the share of those sessions with an ad (80 % → 39 %), and `build_version` coverage.

## 99. 0.7.9 = 0.7.8 with a new version number, for YouTube review

- Same as §91: 0.7.8 went live in the Playgama catalog through the direct update, which never reaches YouTube. Afterwards the console refuses a review submit of the same build ("Nothing has changed since the last submitted version").
- 0.7.9 is 0.7.8 with `BUILD` raised, so the console can submit it for review (YouTube included).

## 100. 0.7.10 = 0.7.9 with a new version number

- 0.7.9 was submitted for review on Dec 20, but the console offered the update only for Playgama and Lagged, not YouTube. 0.7.10 is the same build with `BUILD` raised, so it can be submitted again.

## 101. 0.7.11: first match right after the cones, starter cash trap, download retries, faster first frame

- **Why:** Playgama telemetry for Dec 20–24 (new players, by last tutorial step reached). On 0.7.8, 24 % left right after the Dribble Cones, the largest exit. Real players built the Team Bus at a median of 216 s, a guided bot at about 60 s, and 88 % of those who reached the first match had bought Shooting Lane 2 before it.
- **First match right after the cones** (replaces §94's order):
  - The line is now Cones → Team Bus → first match → Waiting Bench → Shooting Lane 2 → Team Bench → Passing Wall → Cone Lane 2 → Ball Boy. The Waiting Bench is at the far left of the park, the Team Bus at the far right.
  - The pads of the Waiting Bench, Shooting Lane 2, Team Bench and Passing Wall appear once the Team Bus is built. They lie between the drills, and a pad takes cash after 0.12 s: a bot that only followed the guide lost $38–45 to the Team Bench while saving $85 for the bus. They are hidden rather than inactive, because a pad that ignores the player looks broken.
  - Old saves keep what they have built. One that has no Team Bus yet sees those four pads again after building it.
  - Step count (16) and `tut_*` names are unchanged, so the funnel stays comparable by `build_version`.
- **Economy around it:** with the bus first, its $85 no longer breaks up the saving for the Ball Boy. The sim's "max purchase gap" check failed on one of its three seeds, so 25–33 seeds per setting were compared.
  - A first-match **win** pays $100 (`match.firstWinCash`), later wins $120 as before. The full prize started a four-pad spree followed by a long wait.
  - The economy bot sells its first graduate even though it already has a team bus. It used to promote everyone once the bus was there. In 0.7.10 it sold one or two before the bus in 38 of 40 runs, so this keeps the model the same.
  - Runs over the gap limit: 0.7.10 6 of 50, now 5 of 50. Median longest gap: 31 → 28 s (focused), 34 → 32 s (distracted).
  - The Ball Boy now comes at a median of 2:07 for the focused bot (was about 2:20). The sim's floor for it is 2:00 (was 2:15).
- **Starter cash trap (bug):** with only one of the two starter piles picked up, the Shooting Goal wasn't affordable and the guide said "Save up" forever, with no income. The crate and goal steps now use the "how to earn the rest" hint, which points at the other pile.
- **Failed downloads (bug):** one failed Area 1 file left the player on the loading bar for good (33 Xiaomi players in five days). `retryUntilDone` tries each file again after 0.3, 1, 2.5 and then every 5 s (`BALANCE.boot.assetRetryMs`). `asset_retry` {file} is sent once per session, so we can see how often it saves a session.
- **Faster first frame:** ported from `claude/magical-sagan-4byja1`, which was never merged:
  - `Batch.bake` copies arrays from a per-source template instead of rebuilding three's shape geometries (620 rounded boxes at boot);
  - only the coach portrait renders before the first frame, the rest of the icon atlas in idle slices afterwards;
  - Area 1 models are preloaded from `index.html` and start downloading before the platform SDK is awaited.
  - Measured there on mobile (Fast 4G, 4× CPU, 1.5 s Bridge init): 8.3 → 5.9 s. Not measured again on this build.
- **Result (guided bot, 4 seeds):**

  | | 0.7.10 | 0.7.11 |
  |---|---|---|
  | Cones → Team Bus, perfect player | 44–50 s | 27 s |
  | Cones → Team Bus, distracted (45 %) | 81 s | 41–42 s |
  | Guide target changes on the way, perfect / distracted | 20–23 / 17 | 12–13 / 11 |
  | Ball Boy (end of the line), perfect player | 91–113 s | 104–113 s |

- **What to watch by `build_version`:** cones → bus (0.7.8: about half), crate → goal (8 % never built it), `minute_3`, `first_frame` ms, `asset_retry`.
- **Tests:** new unit tests for the pad order, both starter piles, the retry helper and the first-win prize, and an e2e test where a model download fails twice. check, test, sim and size pass. e2e on desktop: 6 failures, the same 6 as 0.7.10 run side by side on the same machine.
- **Build:** `BUILD` 0.7.11. To reach YouTube, submit it for review in the console (§91).
