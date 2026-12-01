[![make.fun](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![rank](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/cholick0/game-from-one-prompt-2/rank.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)
[![reward](https://make.fun/badge/post-x-the-agent-builds-a-game-from-20261201-0800/cholick0/game-from-one-prompt-2/reward.svg)](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800?utm_source=github&utm_medium=readme&utm_campaign=post-x-the-agent-builds-a-game-from-20261201-0800)

# Star Catcher: Neon Rain

A tiny browser game built by an AI coding agent from one prompt, for the [$100 make.fun bounty "The agent builds a game from one prompt"](https://make.fun/bounty/post-x-the-agent-builds-a-game-from-20261201-0800).

**The one prompt:** "Build a tiny browser game where I move a glowing basket to catch falling stars for points while dodging red meteors, with 3 lives, a 45-second timer, score display, game over and restart."

## Play

Open `index.html` in a browser — no build step, no dependencies.

- Move the glowing basket with your **mouse, touch, or arrow keys** (A / D work too).
- Catch falling stars: **+10** each, golden stars **+30**. Consecutive catches build a combo bonus.
- Dodge the red meteors: each hit costs **1 life** and breaks your combo.
- You have **3 lives and 45 seconds**. Beat your best score — it is saved locally.
- Press **Space** to start, **R** to restart.

## Files

- `index.html` — page shell, full-screen canvas.
- `game.js` — the whole game: spawning, physics, particles, HUD, menu / game-over screens.
- `main.ts` — the make.fun entrypoint (Node 22, stdlib only): copies `POST.json` to the output directory.
- `POST.json` — the address of the entry's post on X (placeholder until the video is posted).

## The video

The entry's video shows the prompt, the agent building this game, and the finished game being played, ending on make.fun's referral end card. Watch it on X: the post URL goes in `POST.json` once it is published.
