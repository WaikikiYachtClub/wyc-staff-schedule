# How to update the weekly schedule

The schedule page reads one file: `data/schedule.csv`. Change that file, save it on the main branch, and the page updates. You can do this in the browser on GitHub.

Public page: https://waikikiyachtclub.github.io/wyc-staff-schedule/

## Change a shift or start a new week

1. Sign in to GitHub as the Waikiki Yacht Club account.
2. Open the schedule file: https://github.com/WaikikiYachtClub/wyc-staff-schedule/edit/main/data/schedule.csv
3. The first line is the Monday of the week. It looks like this: `week_start,2026-12-21`. For a new week, change that date. Write the year, the month, then the day, with dashes. December 21, 2026 is `2026-12-21`.
4. The second line is the heading. Leave it as `Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun`.
5. Each person has one row. Monday is the first shift, then Tuesday, and so on through Sunday.
6. Type the shift the same way you type it in the sheet. These are real examples from the current week:
   - `OFF`
   - `10:00am-7pm`
   - `6am-2pm`
   - `9:00am-2pm FRYER`
   - `10:00am-4PM X-MAS EVE`
   - `XMAS DAY CLOSE`
   - `5:00pm-Close SALAD`
7. Keep each name spelled the way it already appears. The page shows that spelling.
8. Keep pay rates in the Excel file. This page is public. The file should have names and shifts only.
9. Scroll to the bottom of the GitHub page. Click the green **Commit changes** button. That saves the file.
10. Leave **Commit directly to the main branch** selected. Click **Commit changes** again.
11. Wait about a minute. Open the schedule page and refresh it. If the old week is still there, wait a few more minutes and refresh again.

## Replace the file with a new spreadsheet export

1. In Excel, save the week as CSV.
2. Before you upload it, the file needs this shape. You can fix it in TextEdit or in the GitHub editor:

```
week_start,2026-12-21
Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun
BELLA,OFF,OFF,10:00am-7pm,10:00am-4PM X-MAS EVE,XMAS DAY CLOSE,10:00am-7pm,9:00am-3pm
```

3. Use one week only. Delete any second table under the names. A second table in the same file shows up as extra rows.
4. Open https://github.com/WaikikiYachtClub/wyc-staff-schedule/upload/main/data
5. Drag your `schedule.csv` onto the page. GitHub will replace the old file.
6. Click **Commit changes**. Leave the main branch selected.
7. Refresh the schedule page after about a minute.

The page can also read a CSV whose heading row is `Name` followed by seven dates, such as `12/21/2026`. The first date becomes the Monday. A blank row of weekday names under that heading is skipped.

## What the colors mean

- **OFF** means the person is not scheduled. Hours are 0.
- **Closed** means the cell is a close or holiday note with no start time, such as `XMAS DAY CLOSE`. Hours are 0.
- **Holiday** means the person is working and the cell mentions Christmas or a holiday, such as `10:00am-4PM X-MAS EVE`.
- **Half** means the shift is 5 hours or less, such as `9:00am-2pm`. A 6-hour shift stays a regular shift.
- **Check** means the cell has no start and end time, so the page left the hours blank. It does not guess.
  - `5:00pm-Close` stays on the schedule. Write an end time, such as `5:00pm-10pm`, when you want those hours to count.
  - A short note such as `ME` or `Y` stays as you typed it. Write `OFF` or `XMAS DAY CLOSE` when you want that day to count as 0.
- The week total is **green under 36 hours**, **yellow from 36 through 40**, and **red over 40**. The color is used when every cell has hours. If a cell says Check, the total says **Hours missing**. If the hours that do count are already over 40, the total is red and also says hours are missing.

Each name keeps its color when you change the week. A new name gets its own color.

## If the page looks wrong

Check the first two lines:

```
week_start,2026-12-21
Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun
```

`week_start` should be a Monday. Then check that each shift is `OFF`, a close note, or a start and an end such as `9:00am-3pm`.
