# CYCLE WORLD

> *A world that grows every time you prove you can return to control.*

## What It Is

CYCLE WORLD is a discipline-tracking system built on **time, cycles, and repetition**,
structured through a **3–6–9 progression**. It is not a diet app, a streak tracker, or a
habit logger. It is a **measurement system for repeatable control**.

The system lives inside an **isometric world map**. Every completed cycle doesn't add a
number — it builds land. Structures appear. Districts expand. Fog lifts. Your discipline
becomes a territory you can see.

## Core Mechanics

| Concept | Meaning |
|---|---|
| **Cycle** | One completed fasting duration of a chosen level |
| **Level** | The duration you choose: 12 h / 24 h / 48 h / 72 h / 144 h |
| **District** | The map zone that represents each level |
| **3–6–9** | The progression milestones within each district |

### The 3–6–9 Progression

| Cycles | Rank | Visual |
|---|---|---|
| 1–2 | Unproven | Faint flickering structure, fog present |
| 3 | **Third Gate** | First stable structure — proof of repetition |
| 6 | **Sixth Path** | Expanding district, connecting paths appear |
| 9 | **Ninth Seal** | Full landmark, district fully claimed |

### Districts

| Duration | District Name |
|---|---|
| 12 hours | Foundation |
| 24 hours | Control |
| 48 hours | Endurance |
| 72 hours | Threshold |
| 144 hours | Apex |

## Usage

1. Open `index.html` in any modern browser — no build step required.
2. Select a trial duration from the control panel.
3. The cycle timer begins counting up in real time.
4. Once the full duration has elapsed, the **Complete Cycle** button activates.
5. Confirm completion — your district grows on the map.
6. State is automatically saved in `localStorage` so progress persists across sessions.

### Philosophy

The system **never punishes**. There are no streak losses, no destroyed structures, no
forced behaviour. If a user stops, the world simply pauses. Nothing grows, nothing breaks.

> "We measure what you build, not what you fail."

## Files

```
index.html  — app shell (HTML structure)
style.css   — dark-theme UI, responsive layout
app.js      — state management, isometric canvas renderer, cycle logic
```

## Identity

Once you reach 3 completed cycles at any level, you receive an identity string:

> *"I hold the Third Gate of 12 hours"*
> *"I hold the Ninth Seal of 24 hours"*

This is your statement in visual form — the map behind it needs no words.
