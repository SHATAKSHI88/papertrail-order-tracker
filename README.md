# PaperTrail order tracking

A small order-tracking app: an operations list, order actions with history, a customer status page and a "Today's 10" view.

Built with Next.js (App Router), TypeScript, Prisma 7, SQLite and Vitest.

## Run it

Needs Node 22.12 or newer. After cloning:

```bash
npm install   # installs, creates the database and loads the sample data
npm test      # runs the tests (they use temporary databases, not dev.db)
npm run dev   # starts the app at http://localhost:3000
```

| Page | Address |
| --- | --- |
| Order list | `/` |
| Order details and actions | `/orders/PT-1001` |
| Today's 10 | `/today` |
| Customer status | `/status` (try `PT-1006`, `tom.becker@example.com`) |

"Today" is fixed at Monday 11 January 2027 in `src/lib/config.ts`.

Running `npm install` again keeps changes made in the app. To start over, stop the app, delete `dev.db` and run `npm install`.

## Choices where the rules were unclear

**Dates**
- Day 1 is the first working day after receipt, including for orders received at a weekend. Public holidays are ignored.
- Late means the due date is before today. At risk means due from today through the next 2 working days.
- Delivered orders are neither. Holds do not pause the due date.
- A needed-by date earlier than our due date is highlighted. It does not change late or at risk.

**Moving orders**
- Orders move one stage forward at a time. There is no undo.
- Any stage except Delivered can be held, with a required internal reason. Resuming returns to the stage it left.
- An action from an out-of-date page is rejected.
- A typed name is required for each change.

**What customers see**
- Reference, service, plain-language status, a message and timing.
- A held order shows the optional customer message, or a generic one. The internal reason is never sent.
- A date is shown only if it has not passed and the order is not paused. An undelivered order past its date shows "taking longer than expected".
- A wrong reference and a wrong email give the same error.

**Sample data**
- Emails are trimmed and lowercased.
- PT-1007 and PT-1008 look alike. Both are kept and flagged as possible duplicates.
- PT-1009 is on hold with no reason. It is left empty and shown as "No reason recorded".
- Seeded orders start with no history.

## Part 2: Today's 10

An order's deadline is the earlier of our due date and the customer's needed-by date. Delivered orders are left out. Submitted and on-hold orders appear only if the deadline has passed or is within the next 2 working days.

Ranking:

1. Deadlines from today through the next 2 working days, soonest first, because they can still be saved.
2. Passed deadlines, oldest first.
3. Everything else, soonest first.

Ties go to the order closest to delivery, then by reference. Each pick has a suggested action and a reason, and excluded orders are listed with why. The list is not padded with orders that are only waiting.

**Where it picks badly:** saveable orders always outrank overdue ones. If 10 or more are due soon, a badly overdue customer is left off.

**What I'd ask her first:** [TODO: your question]

## The tool that was new to me: Prisma

**How I learned it:** [TODO]

**One thing that confused me:** [TODO]

## How I used AI

**What it did:** [TODO: tool name and what you used it for]

**What I checked:** [TODO]

**One thing it got wrong or I changed:** [TODO]

## What is unfinished

- No login. Anyone who knows the address can open the operations pages and API, and staff names are not verified.
- No limit on repeated guesses on the customer status lookup.
- A wrong move cannot be undone.
- The out-of-date check compares stages, so a hold and resume between page load and click goes unnoticed.
- There are no automated browser tests.

**What I'd do next:** [TODO: your priorities]

**Time spent:** [TODO]

## Links

- **Video:** [TODO]
- **Hosted version:** [TODO: link, or "not hosted"]
