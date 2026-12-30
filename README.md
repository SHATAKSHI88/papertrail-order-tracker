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

The first install needs internet access, including for Prisma's engine download.

Other commands: `npm run typecheck` checks types and `npm run build` makes a production build (start it with `npx next start`).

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
- An undelivered order shows its expected date, even while paused, until that date has passed. After that it shows "This is taking longer than expected." Delivered orders show no timing.
- A wrong reference and a wrong email give the same error.

**Sample data**
- Emails are trimmed and lowercased.
- PT-1007 and PT-1008 look alike. Both are kept and flagged as possible duplicates.
- PT-1009 is on hold with no reason. It is left empty and shown as "No reason recorded".
- Seeded orders start with no history.

## Part 2: Today's 10

An order's deadline is the earlier of our due date and the customer's needed-by date. Delivered orders are left out entirely. Submitted and on-hold orders appear only if the deadline has passed or is within the next 2 working days.

Ranking:

1. Deadlines from today through the next 2 working days, soonest first, because they can still be saved.
2. Passed deadlines, oldest first.
3. Everything else, soonest first.

Ties go to the order closest to delivery, then by reference. Each pick has a suggested action and a reason, and open orders left off the list are shown with why. The list is not padded with orders that are only waiting.

**Where it picks badly:** saveable orders always outrank overdue ones. If 10 or more are due soon, a badly overdue customer is left off.

**What I'd ask her first:** I'd ask how the operations team wants to balance preventing upcoming delays against addressing orders that are already overdue. In particular, should a severely overdue order ever take priority over an order whose deadline is approaching?

## The tool that was new to me: Prisma

**How I learned it:** I learned Prisma by referring to its documentation and applying the concepts directly while building the project. I worked through defining the schema, setting up migrations and using Prisma Client for database operations.

**One thing that confused me:** Understanding how changes to the Prisma schema are reflected in the database through migrations, and keeping the generated Prisma Client in sync, took some experimentation. Implementing the workflow helped clarify it.

## How I used AI

**What it did:** I used ChatGPT as a development assistant to understand unfamiliar concepts, explore implementation approaches, troubleshoot errors and think through parts of the code structure.

**What I checked:** I reviewed the suggested code, ran the application, checked API responses and ran the test suite to verify that the implementation behaved as expected.

**One thing it got wrong or I changed:** Some suggestions did not fully account for the project's specific business rules and edge cases. I reviewed and adjusted those suggestions rather than using them as-is.

## What is unfinished

- No login. Anyone who knows the address can open the operations pages and API, and staff names are not verified.
- No limit on repeated guesses on the customer status lookup.
- A wrong move cannot be undone.
- The out-of-date check compares stages, so a hold and resume between page load and click goes unnoticed.
- There are no automated browser tests.

**What I'd do next:** I would first add authentication and role-based access for operations users, then add rate limiting to the customer status lookup. After that, I would improve action safety with a reliable version check and a controlled correction or reversal workflow, and add automated browser tests for the main user journeys.

**Time spent:** Approximately 4 hours.

## Links

- **Video:** - https://drive.google.com/file/d/1Rkcy3uZSDKFZ5PzGmDQrCuTD21EnCo4m/view?usp=drive_link
- **Hosted version:** Deployed on Render — https://papertrail-order-tracker-0fux.onrender.com/
