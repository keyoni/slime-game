# Slime odd-jobs shop: design draft (levels 1 to 3)

A draft to argue with, not a spec. It replaces the tab-and-button format of
the current Slime Shop with point-and-click rooms and a town map, and moves
the heart of the game from fighting to finding out what slimes are good for.
Inspiration: slime-tamer stories like *By the Grace of the Gods*, where every
new kind of slime solves a real problem and a business grows out of that.

## Decided so far

- Point-and-click rooms and a town map, 2D, drawn with the Toon Lab.
- An odd-jobs shop staffed by slimes; a new slime roster (below).
- The player is an adventurer who takes guild quests and earns better gear.
- A day cycle, not real-time timers.
- Slimes do not fight for now. The adventurer fights alone.
- About a dozen slimes by the end of level 3, each known by name.
- Scope: the first three levels only.
- Slimes have no faces: a see-through body with a core inside.
- The look is the soft slimes from `3d/slimes` (see "The look that is in the
  game"). It replaces explorations A and C combined, which were lovely as stills
  but too slow to play.
- Slimes stay faceless for the most part. Feelings show in how they move. The
  one exception so far is Peep, a customer who is nothing but eyes.

## Playable so far (level 1)

`npm run dev`, then open `/odd-jobs.html`. The first Slime Shop is still at `/`.

- **Yard**: two plain Dew slimes, and three foods to drag onto them. Three of
  the same food and a Dew changes.
- **Shop**: two work stands. A worker on a stand takes in any job it can do,
  and you see the thing being fixed inside it. Poke it to hurry it along.
- **Board**: an order nobody can do is pinned as a hint, and comes back once
  you have the right slime. A dead lantern on day 2 leads to Wick.
- **Growing the staff**: a worker that has done 3 jobs and eaten 2 of its own
  food splits off a new Dew. Coins can also adopt one.
- **Days**: morning, open, evening. The game saves each morning.

| In the game | Was | Eats | Does |
|---|---|---|---|
| **Mop** | Scrub | grime | washes shirts and kettles |
| **Patch** | Tack | sap | mends pots and boots, with gold in the cracks |
| **Sprig** | Balm | herbs | brings plants back |
| **Wick** | Glow, moved up from level 3 | embers | lights lanterns, and the shop at night |

Not built yet: the town map, the guild, quests and fights, traits, two-need
orders, duos and the rank-up. Stew, Brick and Zip from `3d/slimes` have no role
yet; Stew and Kiln look like the same slime, and Brick could be a level 2 hauler
and builder.

### The look that is in the game

The slimes are made in Blender: `3d/slimes/blend/slimes.blend` holds every body,
color, look and face, and the things in and on them. Old Bram is
`3d/slimes/blend/people/bram.blend`. To bring a change into the game:

1. Edit and save the `.blend`.
2. In the `3d` folder: `zsh update_page.sh slimes`
3. Here: `npm run slimes`

That writes `src/odd-jobs/slimes/blender/*.json`, which nobody edits by hand.
If something was renamed or removed in Blender, `npm run build` points at the
code that used it.

How slimes move, feel and do tricks is code, in `src/odd-jobs/slimes/`, and that
is the main version: new moves made in `3d/slimes` have to be brought across by
hand. `index.ts` lists what each file is for.

Mop, Patch and Sprig wear their own models, a little bigger than in Blender. Dew
and Wick have no model yet, so they use the plain gumdrop and tall bodies in
colors only the game has. The things people bring in, the foods and the shop
itself are still drawn in code.

The game's own workers, foods and broken things are in `src/odd-jobs/kinds.ts`;
a new worker is one food, one kind and one item.
The townsfolk are the characters from `3d/slimes`, with their faces off.

## The idea in one paragraph

You are a rookie adventurer who is better with slimes than with a sword. You
run an odd-jobs shop in a small town. Slimes become new kinds depending on
what they eat, and every kind is good at some chore. Townsfolk bring problems
to the counter, your slimes fix them, and the coin buys gear for guild
quests, which is where new things to feed slimes come from.

## The loop

```
quests and foraging  ->  new feed  ->  new slime kinds  ->  new shop services
        ^                                                          |
        +----------  better gear  <-----  coin and reputation  <---+
```

## A day

1. **Morning**: place slimes at the shop's stations and open the door.
2. **Day**: go out on the town map for one outing (a quest, a foraging
   trip or a call-out job). The shop runs without you.
3. **Evening**: read the day's takings, feed, research, combine.

The choice that makes it a game: **a slime can only be in one place.** With
about a dozen slimes, each one is at a station, out on a call-out job with
you, or resting in the yard. Hybrids and a growing staff are how you stop
having to choose.

## Slimes

Every slime starts as a **Dew** slime. Feeding it the same kind of thing a
few times turns it into that line. Slimes level by working (shop jobs and
call-outs), and a well-fed, high-level slime **splits** in two, which is how the
staff grows.

A first sketch of the kinds (`art/slimes.model.js`, drawn with the Toon Lab):

![The eleven slime kinds](slimes-sketch.png)

### Looks tried

Four kinds redrawn with more in them (suds for hair, a leaf caught in amber,
a wind-up key, a furnace door for a mouth), then the same data drawn in eight
of the library's looks (`art/slime-styles.model.js`). None is chosen yet.

![Four slimes in eight looks](slime-styles.png)

### Without faces

An earlier try in bold cel, at slimes with no eyes or mouth: wet
shine, drips and a puddle; an optional core (one solid thing inside that
drifts toward what the slime attends to); and moods read from the body alone
(`art/slime-faceless.model.js`).

![Faceless slimes: bare, with a core, acting](slime-faceless.png)

### Soft, see-through slimes (six explorations)

The bold cel tries read as basic and not slimy. Six explorers then drew the
same scene (four kinds on a shop counter, one wrapped round a cup) aiming for
soft, squishy, see-through and gentle in colour: three with the Toon Lab,
three without. Frames are in `docs/explore/`, sources in `art/explore/`.

![Six explorations](explore/sheet.jpg)

What it showed: the library had no way to paint a see-through body (a part's
`alpha` only fades it), so all three library explorers wrote the same missing
tool, a jelly painter that redraws what is behind a body inside its outline,
bent and tinted. With that one tool the library frames (A, C) hold up next to
the hand-written ones. C, where each kind's shape comes from how its material
behaves (Scrub froths, Tack strings and clings, Tin beads up, Kiln slumps in
folds), tells the kinds apart best.

In motion: each explorer animated its scene as an 8 second loop (a hop and
landing, a press, drips, bubbles). All six, twice each, are in
[`explore/slimes-in-motion.mp4`](explore/slimes-in-motion.mp4); each source
folder's README has the command for its own clip. As written, five of the six
take about 0.3 to 0.8 s to draw one frame in headless software rendering, so a
game would bake them to sprites or simplify; the shader is the one that would
run live on a GPU.

#### A and C combined

The owner picked A and C. `art/explore/lib-combo/` joins them: C's shapes and
motion (built from how each material behaves) with A's cleaner jelly paint,
one merged painter (`jellyGround`, `jellyBody`, `pressPair`), softer sagging
bodies and a press where both slimes deform. About 42 ms a frame, down from
400 to 850.

![A and C combined](explore/lib-combo.jpg)

In motion: [`explore/slimes-combined.mp4`](explore/slimes-combined.mp4).

### Diet lines

The "On a quest" column is for later: slimes stay out of fights for now.

| Slime | Eats | Odd jobs | On a quest |
|---|---|---|---|
| **Scrub** | grime, soot, stains | washes laundry, floors, chimneys | wipes poison and muck off the party |
| **Tack** | tree sap, resin | glues, patches, waterproofs | sticks a monster in place for a turn |
| **Balm** | herbs, petals | tends plants, soothes scrapes, scents linen | heals |
| **Tin** | rust, ore crumbs | de-rusts, sharpens, fixes tools | wraps your arm as a shield |
| **Kiln** | embers, charcoal | dries, warms, bakes | burns |
| **Gobble** | scraps, rubbish | hauls junk, clears drains, leaves compost | sniffs out extra loot |

### Fusions (combine two lines)

| Slime | From | What is new |
|---|---|---|
| **Steam** | Scrub + Kiln | washes, dries and presses in one step |
| **Solder** | Tack + Tin | mends metal properly, and upgrades your own gear |
| **Tonic** | Balm + Gobble | brews tonics from scraps, to sell or to drink on quests |

### Rare (a diet only found on quests)

| Slime | Eats | Use |
|---|---|---|
| **Glow** | glowcap mushrooms from the marsh | lights lamps and signs; shows hidden things on night quests |

### Huddle (level 3)

Three slimes of one kind can huddle into one **big** slime for a large job or
a boss, then come apart again.

### Traits

Keep the six traits (Brave, Sturdy, Swift, Clever, Charming, Hungry) and
reword them so each matters in both the shop and on quests.

## The shop

- An **order** is an item with one or more needs, in order: a muddy coat is
  *wash, then dry*; a rusty scythe is *de-rust, then sharpen*.
- A **station** holds one slime. The row of stations is the pipeline.
- **Good combos**, in the order they unlock:
  1. **Coverage**: every need has a slime that can do it.
  2. **Fusion**: one hybrid does two steps and frees a station.
  3. **Duos**: named pairs side by side give a bonus, found by trying and
     kept in the notebook. Examples: Scrub + Kiln "Wash and dry" (faster),
     Scrub + Balm "Fresh linen" (bigger tips), Tack + Tin "Good as new"
     (repairs last longer).
- An order you cannot fill yet stays pinned to the board as a **hint** at a
  slime you have not found.
- Level 3 adds **contracts**: a standing daily order (the inn's laundry) that
  pays every day a slime is kept on it.

## Adventuring

Small on purpose. You fight alone for now; slimes help before and after
(tonics to drink, gear they mended or made).

- **You**: strike, guard, use an item.
- **Later, maybe**: a slime or two comes along, each with the one trick in
  the table above.
- **Quests** come from the guild board: *gather* (fetch things, maybe one
  fight), *hunt* (clear two or three fights), and *call-outs* (take the
  right slime to a job in town, no fighting).
- **Gear** has three slots: weapon, armor, charm. One tier per level, and the
  best tier is made by your own slimes.
- The existing turn-based combat code is reframed (one adventurer against the
  monsters) and the element chart is dropped.

## The town map

A painted map. Click a place to go there. Places appear as you rank up.

| Place | From | What it is for |
|---|---|---|
| Shop and yard | start | stations, counter; slimes live in the yard |
| Guild hall | start | quest board, rank-ups |
| Market square | start | buy feed and gear, sell extras |
| Mill meadow | level 1 | sap, herbs; first fights |
| Tavern row | level 2 | call-out jobs; soot and scraps |
| Old quarry | level 2 | rust, ore, embers; tougher fights |
| Glowmarsh | level 3 | glowcaps; night quests |
| Hilltop manor | level 3 | contracts and big jobs |

## The three levels

| | Level 1: New in town | Level 2: Known in town | Level 3: Worth crossing town for |
|---|---|---|---|
| **Slimes** (owned) | Dew, Scrub, Tack, Balm (about 4) | Tin, Kiln, Gobble; fusions Steam and Solder; splitting (about 8) | Tonic, Glow; the huddle (about 12) |
| **Shop** | 2 stations, one-need orders | 3 stations, two-need orders, duos | 4 stations, contracts |
| **Quests** | gather, first hunts | hunts, call-outs | night quests, big jobs |
| **Gear** | hand-me-downs | guild-issue iron, Solder upgrades | slime-made (waterproof cloak, Tin buckler) |
| **Rank-up** | clear out the guild's cellar: one cleaning job and one fight | the thing living in the quarry | unblock the town's old waterworks: a dungeon that is also a cleaning job |

Each rank-up needs both halves of the game: the right slimes for the job and
enough gear for the fight. Nothing past level 3 is scoped.

## What to build first

Level 1 only, in this order:

1. The yard: slimes wander, feed by dragging, Dew becomes Scrub / Tack / Balm.
2. The shop floor: two stations, customers, one-need orders, the hint board.
3. The day cycle and the town map with four places.
4. The guild board and the meadow: gather quests, one kind of fight.
5. The notebook (lines found, orders seen).

## From the current code

- **Keeps**: traits, combine odds, the turn-based combat engine, expeditions
  (as foraging), customer requests (as orders), saving.
- **Goes**: the fire / aqua / leaf / rock chart, the loot shelf, the forge as
  a separate screen.
- **Art**: drawn with the Toon Lab library (`keyoni/exploring-2d-graphics`),
  copied in the way its guide describes. Slimes are its `blob` body plan.

## Open questions

1. What the rest of the town looks like. The yard and shop set the style.
2. Is the adventurer a set character or one the player dresses and names?
3. Slime names: the names in the game and the older ones below are all placeholders.
