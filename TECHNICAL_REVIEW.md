# Ruins Arena Next — Technical and Game Design Review

**Review date:** 31 December 2026  
**Repository:** `Sunamys/ruins-arena-next` (not the original `ruins-arena` repository)  
**Reviewed baseline:** [`ed7a6e0`](https://github.com/Sunamys/ruins-arena-next/commit/ed7a6e043548f367d90218997a349fd66800e0b0)

This is an independent review of the Three.js prototype, game design, and proposed Godot transition. It is a reference for future development alongside [GAME_NOTE.md](GAME_NOTE.md), [CLAUDE.md](CLAUDE.md), the topic notes, and [godot/PLAN.md](godot/PLAN.md). It records recommendations, not approved design changes.

**Review limitations:** The repository's core source, notes, Godot prototype, and the deployed game's opening screens were inspected. A local build, full gameplay test, fresh automated test run, and representative hardware profiling could not be completed. Code-level findings are supported by static inspection; performance bottlenecks and balance concerns are hypotheses until measured with the real game. The figures reported below from repository notes were not independently benchmarked in this review. Source line references refer to the reviewed baseline and may move as development continues.

## Summary

Moving to Godot is a sensible direction, particularly if a native desktop/Steam release is the eventual goal. The existing game already has a recognizable artistic identity and enough core mechanics to be interesting. Its biggest risks are growing combat complexity, rendering cost, multiplayer reliability, custom engine infrastructure, and the cost of maintaining two implementations.

**Preserve the watercolor aesthetic, illuminated manuscript interface, sound identity, Arthurian and historical themes, verticality, deliberate weapon motion, and unique combat rules.** Do not assume that switching engines requires replacing the game's identity.

### Priority overview

| Finding | Priority | Evidence/status |
|---|---|---|
| Painterly shader, shadows, animation and effects may be expensive together | High | Rendering code inspected; GPU profiling needed |
| Tests are not a prerequisite of deployment | High | Confirmed workflow omission |
| Globally shared mutable map state | High for server migration | Confirmed architectural weakness |
| Unbounded multiplayer input queues | High for public multiplayer | Confirmed missing limit |
| Grail search mutates its starting direction | Medium | Code-level logic issue |
| Arthur riding angle can be clipped by serialization | Medium | Code-level edge case |
| Temporary graphics resources are not consistently disposed | Medium | Confirmed omissions; memory growth unmeasured |
| Godot prototype combat values differ from the browser version | High for migration | Confirmed discrepancy |
| Mary may be too versatile; Arthur may struggle with closing distance | High design-testing priority | Bot results are suggestive, not proof |
| HUD and scoreboard emphasize damage rather than winning the objective | Medium | Confirmed UI emphasis; effect on player behavior needs playtesting |
| Complex combat interactions and limited onboarding | High design-testing priority | Design risk |
| Scope creep and duplicated work during engine migration | High | Project planning risk |

## 1. Technical performance and architecture

### 1.1 Watercolor rendering

Source: [src/view.ts, lines 163–182](src/view.ts#L163-L182), [lines 339–341](src/view.ts#L339-L341), [lines 509–527](src/view.ts#L509-L527).

The full-screen painterly filter evaluates four 3-by-3 patches of pixels (36 texture sample calls), four neighboring samples for edge treatment, and a sample for brush selection. That is roughly 41 texture sample calls per pixel along the normal enabled path, not including optional glow or spell effects.

At a 1920×1080 render resolution and 60 FPS, that amounts to about 5.1 billion shader texture sample calls per second. This is not a measurement of actual GPU memory reads, GPU time, or achievable FPS: caches, render scale, hardware, and other shader work all matter.

Combined costs include:

- A 4-sample HDR intermediate render target.
- Dynamic 2048×2048 directional shadows.
- Five extra quarter-resolution glow passes when enabled.
- Ten skinned characters, procedural movement, hair and cloth.
- Transparent particles and painted spell effects.
- Repeated scenery and grass.

The adaptive resolution logic reduces quality after sustained slow frames but does not have a corresponding recovery mechanism to restore higher quality when performance improves.

**Recommendations:**

- Keep the watercolor filter; it is a defining feature rather than something to remove for convenience.
- Profile GPU frame times and compare with the filter, glow, shadows, cloth and effects individually reduced or disabled in diagnostic builds.
- Investigate lower-resolution or cheaper edge-preserving filtering, adjustable shadow resolution and render scale, and full-resolution HUD text and critical character silhouettes.
- Provide sensible quality presets and a recovery mechanism with hysteresis so quality does not fluctuate rapidly.
- Use animation and cloth level of detail for distant fighters, preserving important attack telegraphs.
- Keep existing instancing and merged geometry strategies where appropriate; use spatial grouping for large vegetation instance batches in Godot.

The [Godot prototype brush shader](godot/game/brush.gdshader) retains much of the same sample cost and uses `folk[2]` for fine-brush regions. Scaling this to ten fighters will require a scalable character mask or another approach that preserves the desired finer character detail. Profile the shader in the actual renderer on the owner's computer before committing to a solution.

### 1.2 The simulation is not the obvious first performance target

The existing [Godot migration plan](godot/PLAN.md) reports the following browser measurements:

| System | Reported time per simulation step |
|---|---:|
| Game rules | 0.16 ms |
| Bot AI | 0.11 ms |
| Combined | 0.27 ms |
| Frame budget at 60 FPS | 16.67 ms |

These are promising measurements. Do not spend weeks micro-optimizing TypeScript rules or introduce complex spatial partitioning merely because a loop looks inefficient. First profile real ten-player matches, maximum-effect battles, animation, and the replay work performed by online clients.

For performance validation, report CPU and GPU frame-time distributions (especially slow frames), draw calls, memory, long-session behavior and host/guest reconciliation costs. Test a normal match and deliberately demanding scenes such as simultaneous ultimates. Measure on representative hardware, not only a remote or software-rendered browser.

### 1.3 Too much custom game-engine infrastructure

The browser implementation has custom physics/collision, animation blending and IK, cloth, particles, navigation, spatial audio, networking and rendering alongside the actual game rules. It is impressive for a prototype, but maintaining all of those systems adds substantial work that does not uniquely define Ruins Arena.

Godot should replace general-purpose infrastructure where its built-in tools can achieve the desired result. Retain custom rules where needed to preserve the movement, combat, precise hit timing, animation feel and historical weapon styles.

### 1.4 Dense code and hard-to-maintain files

Approximate source sizes at review time:

| File | Source size |
|---|---:|
| `src/view.ts` | 213 KB |
| `src/sim.ts` | 200 KB |
| `src/body.ts` | 153 KB |
| `src/main.ts` | 69 KB |
| `src/bots.ts` | 31 KB |

Large files are not inherently a defect, but many lines compress whole blocks of logic into one line. This makes human review, AI-assisted editing, localizing bugs, and merging simultaneous changes harder.

For Godot, divide responsibilities into small, readable systems: input, movement, combat, status effects, class abilities, match objectives, bot decisions, networking, animation/presentation and UI. Keep shared tuning values in typed data/resources rather than scattering duplicates throughout scripts. Avoid a premature elaborate framework or forcing every small system into a separate abstraction.

## 2. Specific code findings

### 2.1 Grail steering search changes direction during evaluation

**Priority:** Medium.  
**Source:** [src/sim.ts, lines 1195–1197](src/sim.ts#L1195-L1197).

The Grail evaluates 24 candidate directions using `w.dir + k * Math.PI / 12`; when a better candidate is found, it immediately changes `w.dir`. Subsequent candidates are therefore calculated using a changed base angle rather than a fixed set of evenly spaced directions.

Proposed resolution: retain the starting direction, evaluate candidates relative to it, retain the best candidate separately, and assign the chosen direction after the loop. Test a symmetric arena and known obstacle arrangements, including mirrored scenarios.

### 2.2 Arthur's riding direction can be clipped in online snapshots

**Priority:** Medium.  
**Source:** [src/net.ts, lines 19–20 and 34–41](src/net.ts#L19-L41), [src/sim.ts, line 768](src/sim.ts#L768), [lines 1106–1107](src/sim.ts#L1106-L1107).

`rushDir` is packed with the fixed-point timer format: a signed 16-bit value scaled by 1,000. The maximum representable magnitude is 32.767 radians. Player aim can accumulate rotations without normalization, and the ride initializes `rushDir` from that aim. A sufficiently large angle (more than about five full turns from zero) can be clipped instead of preserving its equivalent heading on a guest's copy.

Normalize angles before packing and/or use an angle-appropriate representation, and test a snapshot round trip with repeated clockwise and counterclockwise rotations. Compare orientation and movement, not merely raw angle equality, since angles differing by whole turns represent the same direction.

### 2.3 Host input queues lack a hard bound

**Priority:** High before public multiplayer.  
**Source:** [src/net.ts, lines 121–130](src/net.ts#L121-L130).

Received inputs are queued and stale/implausible sequence jumps receive some checks. The queue is shortened when it grows, but there is no hard maximum queue length or sustained input rate limit.

For friends-only prototype play this is less urgent. Before public matchmaking, enforce bounded queues, packet/schema validation, reasonable rates, sequence windows, and server-derived authoritative gameplay state. Test malformed inputs, bursts, high latency and recovery after interruptions. Avoid relying on the sending client to enforce fairness.

### 2.4 Mutable map geometry is shared across matches

**Priority:** High for a multi-match server.  
**Source:** [src/sim.ts, lines 54–60](src/sim.ts#L54-L60), [lines 487–501](src/sim.ts#L487-L501).

`STONES` and related map/collision caches are mutable module-level state. Arthur's raised slabs are inserted into the map during a match step. This works with the existing single-match assumption, but a second match in the same process, including queries performed between simulation steps, can observe the wrong arena or dynamic obstacles.

Give each match its own arena and dynamic collision state. Reuse immutable static map definitions where practical. Add a regression test that interleaves two matches on different maps and different raised-slabs states, then verifies independent collisions, line of sight and AI decisions.

### 2.5 Temporary graphics resources are not consistently disposed

**Priority:** Medium.  
**Source:** [src/view.ts, lines 406–417](src/view.ts#L406-L417), [line 524](src/view.ts#L524).

Some effects allocate geometries and materials on creation, then remove the mesh or dispose only its geometry when it expires. Match reset removes some active effects without consistently disposing of the resources they own. This is a plausible source of GPU resource accumulation, although repeated-match memory growth was not measured during this review.

Use explicit ownership for resources and dispose owned geometries/materials on expiry or reset. Do not dispose shared textures or materials while another object uses them. Extend the existing particle pooling where profiling justifies it. Measure resource counts and memory across many matches, resets and class changes.

### 2.6 Passing gameplay tests is not required to deploy

**Priority:** High and relatively easy to address.  
**Source:** [.github/workflows/pages.yml](.github/workflows/pages.yml).

The workflow installs dependencies and runs the build, but omits `npm test` before publishing. This means a game version can deploy even if gameplay rules have regressed while compilation succeeds.

Add the existing gameplay tests to CI and make their passing status a prerequisite for deployment. Retain browser checks and real-hardware profiling as appropriate for the size of a change. Automated tests are already a strength of this project; make them part of release protection.

### 2.7 Godot combat values already differ from the Three.js baseline

**Priority:** High for migration.  
**Source:** [src/sim.ts, line 117](src/sim.ts#L117), [godot/game/knight.gd, line 6](godot/game/knight.gd#L6).

Arthur's three forward light attacks use different wind-up timings in the browser rules and the existing Godot experiment:

| Attack | Three.js | Godot prototype |
|---|---:|---:|
| First cut | 0.32 s | 0.21 s |
| Second cut | 0.28 s | 0.21 s |
| Third cut | 0.35 s | 0.26 s |

This prototype was made before later balance changes, so the discrepancy is not evidence that its original implementation was wrong. It does demonstrate the risk of separately maintaining combat tuning in two codebases. Recovery, damage and other parameters also need parity checks.

Freeze and document the browser reference behavior before migration. Export agreed tuning data, seeded input sequences, and expected results. Compare the Godot implementation against them instead of assuming a generated translation is correct.

### 2.8 Damage statistics are client-local

**Priority:** Medium.  
**Source:** [src/main.ts, lines 105–108](src/main.ts#L105-L108), [lines 173–181](src/main.ts#L173-L181).

The browser accumulates damage totals from received events rather than carrying the complete authoritative statistic in snapshots. A late-joining player does not have complete damage history from earlier in the match, so scoreboards may differ between peers. Keep authoritative match totals in the match state and send them with the necessary snapshots or roster information, including for late arrivals.

## 3. Game design critique

All design changes below are recommendations to test or discuss, not automatic instructions to change established mechanics.

### 3.1 Mary may be too versatile; Arthur may have difficulty closing distance

The 16-match bot sample recorded in [notes/fight.md](notes/fight.md) reported these approximate kill/death ratios:

| Class | K/D |
|---|---:|
| Mary | 2.15 |
| Lilith | 1.04 |
| Arthur | 0.61 |

The figures are experimental bot results, not human win rates. The game note documents another sample with the same general ordering. Arthur's protection and area control may contribute substantially without producing kills, and differences in bot behavior may explain some of the gap.

Mary combines healing, cleansing, a multi-target beam passing through stones, crowd control that bypasses blocking, aerial movement, and a potentially fight-ending ultimate that fully heals allies. She may have too few weaknesses for such a versatile healer. Arthur, meanwhile, must close distance to realize much of his sword kit's value, moves more slowly, and climbs more slowly without a shield.

Do not immediately nerf Mary or buff Arthur on the basis of K/D. Test:

- Five Marys against a balanced team.
- All-Arthur and all-Lilith teams, and other compositions.
- Skilled ranged players versus Arthur's ability to approach and disengage.
- How often Final Dawn determines an entire fight, and whether its tells and counters are intelligible to newcomers.
- Whether stacked healing prevents opponents from applying meaningful pressure.
- Objective contribution, win rate, survivability, healing, protection, displacement, and performance at different skill levels, not just kills.

### 3.2 Reward playing the objective, not merely fighting

Source: [src/main.ts, line 108](src/main.ts#L108), [lines 173–181](src/main.ts#L173-L181).

In team mode, the Grail determines victory, but the scoreboard prioritizes kills, deaths, damage, healing and barrier absorption; the live meter highlights DPS. Those statistics can encourage fighting instead of objective play. They also underrepresent movement, control, and protection.

Suggested additional measures:

- **Grail contribution:** actual personal contribution to team progress, accounting for the scoring formula and diminishing returns.
- **Objective presence:** time spent contributing near the Grail.
- **Protection:** damage intercepted on behalf of teammates, distinguished from self-protection where feasible.
- **Displacement:** meaningful enemy displacement away from the objective.
- Assistance through control, rescue, and other actions that help the team win.

Do not necessarily remove the DPS meter; it is an intentional feature. Make the most important information clearer and ensure a player who contributes little damage but helps win has visible recognition.

### 3.3 Combat complexity and player onboarding

The game combines directional melee chains, charged attacks, guard counters, critical hits, perfect blocks on both raising and releasing, wavedashes, wall jumps, extended air combat, multiple helpless states, barrier interactions and varied block-bypassing abilities.

These individual mechanics are interesting, but combining the precision of Smash-like fighting, the positioning of a team shooter and deliberate action-RPG attacks in a ten-player fight places a heavy cognitive burden on new players.

- Preserve advanced mechanics without making mastery of them necessary to enjoy the first match.
- Build an interactive practice arena with configurable opponents and a training dummy.
- Teach actions progressively: move/shoot/melee, jump/dash, shield and counterplay, then wavedash, perfect blocks and class-specific techniques.
- Improve feedback about why an attack hit, failed, was blocked or interrupted. Make different helpless states and dangerous unblockable attacks unmistakable.
- Reserve prominent sounds and strong visual effects for meaningful events; ensure the watercolor treatment remains readable amid overlapping effects.
- Compare first-time players' understanding against experienced players' ability to express skill.

### 3.4 Healing, blocking and sustain

A full 300-point barrier also heals its holder for absorbed damage. Ability use restores 12 health and 24 block charge. Meanwhile player damage is adjusted globally with `HARM`. Those mechanics together could create very strong sustain, especially with multiple Marys.

Measure time-to-kill, effective healing, barrier downtime/break frequency, ability/crowd-control uptime, and the opportunity to punish defensive mistakes. Test focus fire, coordinated shields, flanking, and heal-cut effects.

The owner deliberately chose healing on block and no stamina bar. Do not replace these mechanics without evidence and approval. Tune the interaction of existing rules first if sustain proves excessive.

### 3.5 The Grail is one of the strongest original ideas

The mobile Grail objective encourages dynamic positioning and height instead of a conventional static capture point. Its greatest design risk is two teams simply chasing the same moving object in a blob.

Design future arenas and test movement behavior to encourage anticipation, interception, flanking, high-ground positioning, protection, route planning, and deliberate disengagement. Look for ways to let players leverage climbing and mobility around the objective, without making optimal play merely follow it blindly.

The owner has specifically said not to worry about match duration, timeouts and ties for now. This review does not propose changing those rules.

### 3.6 The Green Knight and the tower

The Green Knight's delayed attacks, poise/kneeling vulnerability, headless phase, distinctive story and cooperative revives are a promising foundation for PvE.

Avoid relying mainly on increased health and shortened recovery for subsequent bosses. Distinct attack patterns, arenas, role interactions, cooperative responsibilities and readable counterplay will make bosses memorable without making the whole game universally faster.

Keep the existing non-roguelike tower direction, thematic identity, and class progression rules. Focus on one polished boss encounter before adding more floors, bosses or systems.

## 4. Godot migration recommendations

### 4.1 Native desktop and language choice

The current [godot/PLAN.md](godot/PLAN.md) recommends a native program if Steam is the eventual target. This review agrees. Keep the browser version playable during transition so friends still have the existing link and the new game can be compared against the old.

The reported 25–120× GDScript slowdown came from a small stand-in benchmark. It is a warning worth taking seriously, but not conclusive proof that a carefully implemented GDScript version of the real simulation cannot run well. Benchmark a representative real workload rather than extrapolating blindly.

For a desktop version, Godot .NET/C# is a strong candidate for the combat simulation: typed data, performance, standalone automated testing, and a natural route from TypeScript. Do not convert all TypeScript line for line to GDScript or C# without evaluating whether the underlying system belongs in the engine.

The official stable documentation consulted for this review states that Godot 4 C# projects cannot currently be exported to the web. Verify this for the chosen Godot version before planning a web build. [Godot C#/.NET documentation](https://docs.godotengine.org/en/stable/tutorials/scripting/c_sharp/).

### 4.2 Reuse the engine rather than rebuild it

| Existing system | Proposed Godot approach |
|---|---|
| `sim.ts` | Standalone typed combat/match simulation, initially benchmark C# |
| `body.ts` and motion clips | AnimationPlayer, AnimationTree, Skeleton3D, targeted procedural aim/IK |
| `world.ts` | Godot scenes, imported 3D assets, collision shapes |
| Custom collision | Evaluate engine shape/physics queries while protecting custom movement behavior |
| Repeated grass and scenery | MultiMesh, appropriately spatially grouped |
| Spell effects | Custom shaders, GPU particles, efficient reusable effect scenes |
| Audio | AudioStreamPlayer3D and buses |
| Tuning/ability values | Data-driven Resources or a single plain data source for both versions |
| Browser connectivity | Authoritative game state plus suitable native multiplayer transport |
| HTML/CSS UI | Control nodes and custom themes preserving manuscript aesthetic |

Godot's engine features are tools, not automatic solutions. In particular, do not assume built-in physics produces deterministic network replay across different platforms. Test parity and choose an intentional authority/reconciliation model. Keep animation events synchronized with the simulation's authoritative attack windows rather than making visual motion drive the combat rules alone.

For native multiplayer, distinguish transport and lobbies from game authority, prediction, anti-cheat, and server hosting. A Steam integration can help with connectivity, but does not replace these systems. Dedicated headless Godot servers are supported: [Godot dedicated server documentation](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_dedicated_servers.html). For a private cooperative slice, a listen server can be a reasonable starting point; design the match logic so a dedicated server is possible later.

### 4.3 Suggested architecture

```mermaid
flowchart TD
    A[Player input, bots, network input] --> B[Authoritative fixed-step match simulation]
    B --> C[Movement and collision]
    B --> D[Combat and damage]
    B --> E[Abilities and status effects]
    B --> F[Objectives and match rules]
    B --> G[Snapshots and events]
    G --> H[Presentation: animation, shaders, UI, audio]
    G --> I[Networking: replication and reconciliation]
    G --> J[Replay, metrics and regression tests]
```

The rules layer should not depend on rendering or menus. Use 60 simulation ticks per second as the baseline and compare the feel against the browser. Each match owns its state, arena and dynamic obstacles. Class definitions and ability tuning should be data-driven; gameplay logic remains in appropriate systems. Use explicit event contracts so the presentation can display authoritative outcomes and local prediction without duplicating effects.

### 4.4 Preserve and expand the existing tests

The project already has extensive rule tests, seeded bot matches, animation checks and simulated bad connections. These are among the best existing investments.

- Establish one versioned reference baseline.
- Record representative input sequences, starting state, map and random seed.
- Run comparable scenarios in Godot and compare damage, positions, action/state transitions, timings, scoring and event order with appropriate tolerances.
- Test actual human feel in addition to numerical parity; test animation transitions and foot slip.
- Test 10-player stress, simultaneous effects and replay overhead.
- Test multiplayer between two actual homes with delay, jitter, loss, disconnects and late joins.
- Add continuous integration and require automated checks before deployment.

## 5. Proposed priority checklist

Each stage ends in a testable result. Do not begin a stage merely because this review suggests it; follow the owner's decisions.

- [ ] Freeze major new Three.js features once a migration baseline is chosen. Keep the web game playable and fix issues that threaten it.
- [ ] Require gameplay tests before deploying the browser version.
- [ ] Capture reference behavior and combat/animation timing data, including the identified Godot timing discrepancies.
- [ ] Fix or regression-test the Grail search and riding-direction serialization issues so they are not inadvertently carried forward.
- [ ] Establish localization-ready UI, translation strings and font support in Godot; prioritize Simplified Chinese after English.
- [ ] Create a native Godot stress prototype: ten animated fighters, watercolor shader, representative cloth, shadows, grass and concurrent particles.
- [ ] Profile that prototype on the owner's real computer; compare quality presets.
- [ ] Benchmark the real rules and bot workload in the candidate language and measure online replay cost.
- [ ] Port Arthur's core movement, light/heavy attacks, block, perfect block, and interactions against the agreed baseline.
- [ ] Build a practice arena and use it to refine combat readability and feel.
- [ ] Test networking early, using two players in different real homes and an independent match-state architecture.
- [ ] Finish the Green Knight encounter as a complete cooperative vertical slice with art, animation, sound, UI, revives and match ending.
- [ ] Port Lilith and Mary, then Stonehenge and the Grail team/FFA modes; validate class balance with humans.
- [ ] Revisit game scope, tower progression, public matchmaking and Steam after the foundation is robust.

## 6. Additional project hygiene and strengths

### Additional hygiene

- Maintain an asset provenance/license register for models, images, movements, sounds, fonts, generated content and any third-party assets. Verify distribution rights before commercial release and retain the necessary credit records.
- Check that links described as private in the newly public game note have the intended visibility. This report does not repeat those private links.
- Keep notes accurate and versioned. For example, the README's climb-attack key description should be reconciled with the game note/code, which says melee during climbing.
- Keep the original game repository separate, as requested by the owner. Avoid reimplementing whole browser UI/effects systems multiple times while preparing Godot.

### What the project does particularly well

- The simulation is separate from rendering: this considerably improves portability and testing.
- Seeded bot matches and extensive automated rules tests are already present.
- Bots use essentially the same inputs as human players.
- Many art assets, skeletons, animations and original production scripts are preserved.
- The design notes make creative intent and deliberate exceptions explicit.
- The watercolor style and illuminated book UI are unusually recognizable for an early prototype.
- Arthur, Lilith and Mary have strong thematic identities rather than interchangeable abilities.
- Vertical movement and a mobile objective give the game its own tactical identity.
- Immersive, distinctive sound design and coherent weapon movement are priorities worth preserving.

## 7. Steam market opportunity: China and localization

**Added:** 31 December 2026.

China represents one of Steam's largest language audiences and should be considered early in the Godot transition and eventual Steam launch.

### Market evidence

Valve's [Steam Hardware & Software Survey](https://store.steampowered.com/hwsurvey/) for November 2026 reported the following language shares among surveyed users:

| Language | Share |
|---|---:|
| English | 39.50% |
| Simplified Chinese | 21.90% |
| Russian | 10.22% |
| Spanish (Spain) | 4.68% |
| Brazilian Portuguese | 4.34% |
| German | 2.89% |
| French | 2.44% |

Simplified Chinese was the second-largest language in that survey. Valve also reported a 33.6% Simplified Chinese share in its August 2025 presentation at Devcom, as [reported by Game World Observer](https://gameworldobserver.com/2025/08/29/every-day-more-than-100000-new-buyers-appear-on-steam-and-other-figures-from-valves-report-at-gamescom-2025). Language shares fluctuate, and a language setting is not a direct measurement of geographic location, sales, or potential demand for a particular game.

[Newzoo's 2026 analysis of China's PC market](https://newzoo.com/articles/chinas-pc-market) highlights the prominence of multiplayer and cooperative experiences, making both Ruins Arena's competitive Grail matches and planned cooperative tower potentially relevant to this audience. This is a market hypothesis to validate, not a guarantee of commercial success.

### Why Ruins Arena could appeal to Chinese players

- Skill-based melee combat, competitive positioning and advanced movement.
- Cooperative boss encounters and progression in the tower.
- Distinctive characters, strong ability identities and team interactions.
- A recognizable watercolor visual identity that differentiates the game from other multiplayer titles.

Preserve the Western medieval, Arthurian, and watercolor identity. Reaching an international market does not require changing the game's cultural setting or artistic direction.

### Recommendations for Godot and the Steam release

- Prioritize Simplified Chinese as the first additional localization after English.
- Build localization support into Godot from the beginning: separate translation strings from gameplay logic, avoid hard-coded player-facing text, and use fonts supporting Chinese characters. Test the manuscript-style UI for legibility and layout in Chinese.
- Localize the Steam store page, trailers' captions, menus, HUD, ability descriptions, tutorials, and important gameplay feedback. Keep Steam language-support declarations accurate.
- Have a native Chinese speaker review translations, especially Arthurian names, religious terminology, combat mechanics and tone. Use consistent terminology across the game.
- Test multiplayer connectivity, latency and reconciliation with Asian players; evaluate regional server placement when the online population and hosting needs justify it.
- Explore Bilibili, Chinese gaming communities, relevant creators and localized playtest recruitment for promotion. Validate audience interest through wishlists, feedback and playtests before expanding marketing expenditure.
- Treat localization for international Steam users and distribution through the separate Steam China storefront as distinct decisions; evaluate the relevant distribution and compliance requirements before pursuing a mainland-specific release.

Sources: the Valve survey and reported presentation above, Newzoo's 2026 analysis, and [Steamworks localization guidance](https://partner.steamgames.com/doc/store/localization).

**Recommendation:** Design for an international audience from the beginning, rather than retrofitting localization shortly before release. This is a planning recommendation; no localization or distribution work is approved by this note alone.

## Overall verdict

The biggest risk is scope creep, not a shortage of interesting ideas. Ruins Arena already contains enough mechanics and personality to be compelling. The next development phase should make those mechanics run reliably, feel excellent, reward objective play, and remain understandable in a ten-player fight.

Godot is a good opportunity to achieve that. Port the distinctive game, not every custom piece of the browser engine. Test the expensive, difficult and uncertain parts early, protect the artistic identity, and finish one excellent playable slice before expanding the scope.

This is a review note only. No gameplay, balancing, build pipeline, or engine code was changed by the review.
