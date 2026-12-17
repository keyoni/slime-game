# 🫧 Slime Shop

A cozy 2D slime-ranching management game that runs in the browser. Raise slimes, evolve
them with food, combine them into rare hybrids, battle monsters for loot, and run a
little shop staffed by your slimes.

> **New direction:** the odd-jobs shop, with soft faceless slimes, is playable at
> `/odd-jobs.html` when the dev server is running. See [docs/design.md](docs/design.md).
> The rest of this page describes the first version, which is still at `/`.

## Core loop

1. **Ranch** — feed Basic Slimes elemental foods (3 feedings of one element evolves
   them), or combine two slimes for %-based mixed outcomes and rare hybrids.
   Combining two *different* hybrids can produce the legendary Prism Slime.
2. **Adventure** — pick a team of up to 3 slimes and fight monsters in 4 unlockable
   zones. Choose **manual** turn-based combat, **auto-battle**, or send the team on
   a timed **expedition** that resolves on its own. Type chart:
   Fire > Leaf > Rock > Aqua > Fire. Win 3+ times in a zone to challenge its
   **boss** for guaranteed Boss Cores (and maybe a Golden Egg...).
3. **Shop** — loot goes on the shelf and sells to customers on real-time timers,
   and customers post special **requests** that pay well above market price.
   The Forge crafts materials into high-value goods and **equippable gear**
   (blades, shields, cloaks, amulets) that boost slimes in battle.
4. **Staff** — assign slimes jobs: Clerk (faster sales), Cleaner (higher prices),
   Forge Crafter (crafting). Each type has a natural calling (★) it's 50% better at.
5. Spend gold on food, slime eggs, ranch/shelf upgrades, and new zones. Repeat!

Every slime is born with a personality **trait** (Brave, Sturdy, Swift, Clever,
Charming, or Hungry) that shapes how it fights, works, and grows. There are 12
slime types to discover in the Slimepedia. Progress auto-saves to localStorage
(old saves migrate automatically).

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check + production build to dist/
```

## Deploying to Vercel

Push this repo to GitHub and import it in Vercel — it's auto-detected as a Vite
project (build command `npm run build`, output directory `dist`). No configuration
needed.
