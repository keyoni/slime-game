# 🫧 Slime Shop

A cozy 2D slime-ranching management game that runs in the browser. Raise slimes, evolve
them with food, combine them into rare hybrids, battle monsters for loot, and run a
little shop staffed by your slimes.

## Core loop

1. **Ranch** — feed Basic Slimes elemental foods (3 feedings of one element evolves
   them), or combine two slimes for %-based mixed outcomes and rare hybrids.
2. **Adventure** — pick a team of up to 3 slimes and fight monsters in 3 unlockable
   zones. Choose **manual** turn-based combat or **auto-battle**. Type chart:
   Fire > Leaf > Rock > Aqua > Fire.
3. **Shop** — loot goes on the shelf and sells to customers on real-time timers.
   Materials can be crafted into high-value goods at the Forge.
4. **Staff** — assign slimes jobs: Clerk (faster sales), Cleaner (higher prices),
   Forge Crafter (crafting). Each type has a natural calling (★) it's 50% better at.
5. Spend gold on food, slime eggs, ranch/shelf upgrades, and new zones. Repeat!

There are 11 slime types to discover in the Slimepedia. Progress auto-saves to
localStorage.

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
