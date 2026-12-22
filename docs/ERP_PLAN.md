# ERP side of Field Sales: plan for approval

Status: **plan and screens approved by the owner on 22 Dec 2026.** New tables and endpoints still need the approvers named in
`humanitbackend` PLATFORM_RULES §8 before they are merged. Dev and production share one database, so everything here is additive.

## What the ERP already has, and the app reuses

| Need | Already in `dev` |
|---|---|
| Visit rules: 100 m + GPS error, check-in stamp, 5 minute minimum, photo, one row a day, review flags | Bank visits, `finscore/banks.controller.js` |
| Schemes and each customer's progress | `distributor.schemes.*` |
| Sales and collection targets | `distributor.targets.*` |
| Outstanding, overdue, bill ageing | `distributor.alerts.receivables.js` (it can already filter by salesperson) |
| Orders and receipts, safe to send twice | `sale-order`, `receipt` with `client_ref` |

## Gaps found in the code that Field Sales must close

1. **Customers are not limited to the salesperson.** `POST /customers/filter` returns every customer of the branch to any signed-in
   user. The new endpoints must pick the person's own customers on the server, never from what the phone sends.
2. **An order does not record who took it.** `createSaleOrder` saves `salesexecutive` as empty. Credit then falls to the
   salesperson set on the customer, which is wrong when someone covers a colleague's route.
3. **A receipt does not record who collected it.** `insertReceipt` saves `performedid` as `0`. Cash handover needs a name.

## New tables

| Table | Holds |
|---|---|
| `customer_visits` | One visit: customer, user, day, check-in and check-out time and position, distance, GPS error, weak-GPS mark, outcome, note, revisit date, photo ids, `client_ref`, when the server received it |
| `field_days` | Start and end of each person's day, with position |
| `customer_shop_locations` | Each shop position: who saved it, when, state (current, waiting, refused), who approved |
| `field_route_stops` | Each salesperson's own route: shops by weekday, in order |
| `field_records` | Links an order or receipt to the visit and the person, so `saleorder` and `receipts` need no new columns |
| `customer_visit_flag_reviews` | What a manager decided about a flagged visit (same as `bank_visit_flag_reviews`) |

## New endpoints, `/field-sales/v1`

All use `auth`, answer `{ status, message, data }`, and take the user, company and branch from the token's own record.

| Endpoint | For | Does |
|---|---|---|
| `GET /bootstrap` | App | Everything the app shows. Shape: `src/data/sample.js` → `sampleBootstrap` |
| `POST /days` | App | Start or end day |
| `POST /customer-locations` | App | `reason: first` is used at once; `reason: moved` waits for a manager |
| `POST /route` | App | Saves the person's own route for one weekday |
| `POST /visits/check-in`, `/visits/check-out` | App | Repeats the distance check on the server; stamps its own time beside the phone's |
| `POST /orders` | App | Calls `createSaleOrder` with ERP prices and tax, sets the salesperson, writes `field_records`. Never trusts the phone's total |
| `POST /receipts` | App | Calls `insertReceipt` with the bills to settle, writes `field_records` |
| `POST /tracker`, `/tracker/detail` | ERP | Visits by person and period, then one person's list |
| `GET /tracker/day` | ERP | One person's day: route, stops, orders, collection |
| `GET /tracker/flags`, `PUT /tracker/flags/review` | ERP | Visits to check, and the decision |
| `GET /customers/:id/visits` | ERP | Visit history on the customer |
| `PUT /customer-locations/:id` | ERP | Accept or refuse a moved shop |

Offline check-ins arrive late. The server keeps both times and marks a visit "sent late" after 30 minutes, for a manager to see.

## ERP screens

Customer › Visit tracker (list and map) · a salesperson's day on the map · visits to check · Visits and shop location on the
customer. A new module access, **Field Sales**, decides who opens them: a salesperson sees their own, a manager their team.

## Order of work

1. Tables and app endpoints, behind a per-company switch that is off. Test on a local database copy.
2. One test shop, two phones, one week on real roads.
3. ERP tracker screens, from the approved boards.
4. First real distributor.

## Decisions

| # | Question | Answer (owner, 22 Dec 2026) |
|---|---|---|
| 1 | Does an order from the app wait for office approval before billing? | **Yes.** It arrives as an open sale order |
| 2 | Location only at start, visits and end, or all day? | **Only at those moments.** No all-day tracking |
| 3 | Who sets each day's route? | **The salesperson, in the app** (`My route`): shops and order for each weekday |
| 4 | Must a visit last 5 minutes, as for banks? | Open. The ERP sets it. "Shop closed" has no minimum |
| 5 | Is a shop photo needed on every visit? | Open. The ERP sets it. "Shop closed" always needs one |
| 6 | Can an order go over the credit limit? | Open. Allowed with a warning now |
