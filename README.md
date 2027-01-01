# Calorie-Tracker-

A calorie and health tracker that runs as a web app (installable as a PWA). No build step: open `index.html` through any static server.

## Project layout

```
index.html        App markup (all tabs, drawers, modals) and script/style links
css/app.css       All styles
js/               App logic, one file per area (loaded in this order from index.html)
  data.js           Food database, combos, exercise and static data
  core.js           State, storage helpers, tab navigation, toast, day navigation
  today.js          Today tab: calorie ring, meals, water, fasting
  food-log.js       Add-food drawer, recent items, combos
  reports.js        Reports tab: food, gym, sleep and office, health, and the weekly report
  body.js           Weight/BMI, sugar, blood pressure, body fat (health window in Profile); exercise log on the Gym tab
  settings.js       Goals, notifications, export
  insights.js       Smart suggestions, calorie balance, health report
  records.js        Lab/medical records, reset
  theme.js          Colour themes, photo backgrounds, glass transparency, text size
  backup.js         Backup and restore, for all profiles or one
  reminders.js      Reminders and habits
  progress.js       Weight goal, progress charts, weekly report card
  planner-share.js  Weekly meal planner, day summary share card
  recipes-streaks.js  Recipe builder, streaks and badges
  copy-and-download.js  Copy meal from a previous day, report download
  barcode.js        Barcode scanner and Open Food Facts lookup
  goal-alerts.js    Protein and calorie nudges on the Today tab
  weekly-pdf.js     Weekly report PDF for a doctor or dietitian
  my-day.js         My Day card: sleep, movement, office time, habits
  gym-data.js       Standard exercise chart for each workout day
  gym-guide-data.js How to do each standard exercise, and which drawings exist
  gym-guide.js      Guide, swaps and pain choices (Gym tab)
  gym-sets.js       Goal, weight range and ticks for each set, rest timer (Gym tab)
  gym.js            Workouts, exercise picks, weight progress (Gym tab) and waist log
  gym-body.js       Monthly body photos (IndexedDB), sizes, body fat estimate and comparison (Gym → Body)
  gym-balance.js    Muscles trained in the last 7 days, and usual or sometimes exercises from real use
  life.js           Life tab: top 3 for tomorrow, and the list editor every list shares
  grooming.js       Habits (ticked on Today, chosen in Settings) and grooming products
  life-plan.js      Life tab: Vision 2027 rings, what to do next, work timer, goal steps, my apps
  life-more.js      Life tab: family plan, professional look, health visits, follow-ups, notes
  period-review.js  Life tab: monthly and quarterly review
  profile.js        Profile tab: details, health readings, due checks, family profiles
  init.js           App start-up (always loaded last)
js/vendor/        Third-party code: ZXing barcode reader (Apache 2.0), used where the browser has no built-in one
sw.js             Service worker: cache name and the list of files cached for offline use
manifest.json     PWA manifest
```

Scripts are plain (non-module) files that share one global scope, so the order in `index.html` matters: `data.js` first, `init.js` last, because it calls into every feature file as soon as it loads.

## Working on the app

- When you add a file under `js/` or `css/`, add it to the `ASSETS` list in `sw.js` and bump the `CACHE` version, so phones pick up the change.
- Keep new features in the file for their area; create a new file for a new area and add it to `index.html`.
- Storage keys are namespaced per profile through `pk()` in `js/core.js`.

- Get dates from `today()` or `isoDate(d)`, never `toISOString()` on the current time, which is the UTC day.
- Run `node tests/my-day.test.js` after changing dates, sleep, movement or the weekly grade.

## Deployment

Pushing to `main` deploys the site to GitHub Pages (`.github/workflows/deploy.yml`).

## Hosting on Cloudflare Pages

Production branch `main`, build command `bash build.sh`, output directory `dist`. Cloudflare Access controls who can open it.
