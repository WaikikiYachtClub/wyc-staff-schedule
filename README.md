# Waikiki Yacht Club — dining and kitchen schedule

Weekly staff schedule for the dining room and kitchen, managed by Bella Ceria. The page reads `data/schedule.csv` in the browser. There is no build step. Edit that file on `main` and GitHub Pages serves the new week.

Two views use the same file:

- **Grid** is one row per person and one column per day. Print this view. It is set up for one landscape page.
- **Days** is a card for each day. People on duty are sorted by start time, with the kitchen last-call note for that day.

The current file is Bella's week of Monday, December 21 through Sunday, December 27, 2026.

## Privacy

GitHub Pages on this account is public. The page shows first names and shift text only. Pay rates and labor cost stay in the Excel workbook. The December 16, 2026 schedule meeting asked for labor cost on the draft; that total is left out of this public page.

`robots.txt` asks crawlers not to index the site. Anyone with the link can still open it.

## Hours

A shift counts when it has a start and an end, including `6am-2pm`, `10:00am-7pm`, and `12p - 10p`.

- `OFF` is 0 hours.
- A close or holiday note with no start time, such as `XMAS DAY CLOSE`, is 0 hours.
- 5 hours or less is marked half day. `9:00am-2pm` is a half day. A 6-hour station shift is not.
- `5:00pm-Close` is shown as written. The end is not a clock time, so the hours stay blank.
- Friday's letter cells (`ME`, `RR`, `Y`, and the rest) are shown as written. They are not turned into OFF, and the hours stay blank.

Week totals are green under 36, yellow from 36 through 40, and red over 40. A week with a blank cell says **Hours missing**. If the known hours are already over 40, the total is red as well.

Kitchen last call is a note on the day cards and under the grid. It is not used to finish a shift that says Close.

- Wed–Thu about 9:00pm
- Fri about 9:30pm
- Sat about 8:30pm
- Sun about 7:15pm, close 8:00pm

## Updating

Bella's steps are in [UPDATING.md](UPDATING.md). The only schedule file is `data/schedule.csv`.

```
week_start,2026-12-21
Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun
BELLA,OFF,OFF,10:00am-7pm,10:00am-4PM X-MAS EVE,XMAS DAY CLOSE,10:00am-7pm,9:00am-3pm
```

The source export also had an undated table under the Christmas week, with another Bella row (`12p - 10p` stations) and a Patty row (pastry prep). Those rows have no dates and they disagree with Bella's dated week, so they are not in `data/schedule.csv`.

## GitHub repository

`WaikikiYachtClub/wyc-staff-schedule` does not exist yet, and this environment cannot create a repository on that account. Create an empty public repository with that exact name. Leave “Add a README”, the .gitignore, and the license unchecked so the repository stays empty. This `main` branch can then be pushed, and GitHub Pages turned on from the `main` branch at the site root, the same way as `wyc-gift-of-sail`.

## Pages setup

This matches `wyc-gift-of-sail` and `wyc-budget-planner`: static files at the repository root, an empty `.nojekyll` file, and GitHub Pages from the `main` branch at `/`. Brand colors, Fraunces, Outfit, the burgee, and the wordmark follow the Gift of Sail site.

Intended public URL: https://waikikiyachtclub.github.io/wyc-staff-schedule/

## Checks

```
npm test
```

The tests lock the December 21 roster, the hour totals, and the rule that a Close end time is not guessed.
