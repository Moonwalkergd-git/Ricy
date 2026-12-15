# Ricy

A study timer that runs entirely in the browser. It has two ways to work: Classic Pomodoro (fixed focus and break blocks) and Reverse Pomodoro (you work for as long as you like and earn a break from it). Tasks, stats, ambient sound and themes are on the same screen.

There is no build step, no dependencies and no server. Open `index.html` and it works.

## Timer modes

**Classic.** Focus, short break, long break, repeat. Defaults are 25 / 5 / 15 minutes with a long break after every 4 focus sessions. All of it is adjustable.

**Reverse.** The clock counts up while you work, up to a maximum you set (60 minutes by default). When you stop, you get a break based on how long you worked. Two rules are available:

- *Ratio*: break = minutes worked ÷ N, rounded, at least 1 and at most 30. The default N is 5.
- *Tiers*: 5 to 20 minutes earns 2, 20 to 40 earns 5, 40 to 60 earns 10, and 60 or more earns 15.

Under 5 minutes of work earns no break under either rule.

## What else is in it

- Tasks: pick one as active and each finished session is counted against it
- Daily goal ring, streak, a 7-day chart and a log of recent sessions
- A Stats page (press `G`) with a 12-week heatmap, focus by hour of day, minutes per task, and totals
- Locked In mode: a plain black fullscreen timer, optionally started automatically when you begin focusing
- Ambient sound (rain, ocean, white, pink and brown noise) generated with Web Audio, so there are no audio files to host
- Your own alarm and ambience loop, uploaded in Settings
- 14 themes
- Cards can be rearranged with drag and drop, or with arrow buttons on touch screens
- Auto-start for the next phase, optional desktop notifications, and the countdown in the tab title
- Installable as an app, and works offline
- A scratchpad that saves as you type
- Backup and restore as a JSON file

Keyboard: `Space` start or pause, `R` reset, `N` skip (or finish, in Reverse), `M` switch mode, `L` Locked In, `T` next theme, `S` settings, `G` stats, `Esc` leave Locked In.


To run it locally, serve the folder over HTTP, for example `python3 -m http.server`, and open `localhost:8000`. Opening `index.html` straight from disk works too, but the offline caching only registers over HTTP.

## Where your data lives

Everything is stored in your browser: tasks, history and settings in `localStorage`, uploaded sounds in IndexedDB. Clearing site data deletes it. Use Settings, then Export, if you care about keeping it.

### Sync between devices

There are no accounts. Sync pushes your data to a private [GitHub Gist](https://gist.github.com) in your own GitHub account.

1. Create a personal access token with only the `gist` scope.
2. Paste it into Settings and press Push. The gist ID appears after the first push.
3. On another device, paste the same token and the gist ID, then press Pull and merge.

Pulling merges the session history and the task list. Settings, theme, notes and card order are replaced by the remote copy. Uploaded sounds aren't synced.

The token is kept in this browser's `localStorage` as plain text, so don't use a token with broader scope than `gist`, and don't enable sync on a shared computer.

## Known limits

- A running timer is not saved. If you close or reload the tab mid-session, that session is lost.
- Notifications and alarms need the tab to stay open. There is no push service.
- Drag and drop doesn't work on
