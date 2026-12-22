# Agro Hands Field Sales

The phone app for a distributor's sales executive: visit retailers, take purchase orders, explain schemes and collect
payments. Android and iOS, built on the structure of `capacitor-native-wrapper`.

Screen designs (app and ERP): https://claude.ai/artifact/RFGEmnVzZ9cGeW2qBde9pG

## Try it

- **On a phone:** GitHub → Actions → the latest "Test and build APK" run → download `agrohands-field-sales-test-apk`,
  install it, then tap **Try with sample data**.
- **On a computer:** `npm install`, `npm run dev`, open http://localhost:3044.

Sample data is invented and never calls the ERP. In sample mode the GPS reading is simulated beside each shop, so check in
works from anywhere.

## Status

| Part | State |
|---|---|
| All screens, visit flow, offline queue | Working, on sample data |
| Sign in with an ERP username and password | Written against the ERP's existing endpoint. Tested with a stand-in server only |
| Loading real customers, bills, schemes and targets; sending visits, orders and payments | Written and tested with a stand-in server. Needs the `/field-sales/v1` endpoints in `humanitbackend`: see [docs/ERP_PLAN.md](docs/ERP_PLAN.md) |
| OTP sign-in, languages other than English, push notifications | Not built |

Until those endpoints exist, a real sign-in answers "Field Sales is not switched on in the ERP yet".

## What is in it

| Screen | What it does |
|---|---|
| My route | The salesperson picks the shops and their order for each weekday. Works without signal |
| Home | Start day, today's route, outstanding, overdue, sales and collection targets, schemes close to a benefit |
| Customers | List and map; overdue, visit due, no location; dues, bills, schemes and visits for each shop |
| Check in and visit | Same rules as bank visits: within 100 m plus the phone's GPS error, minimum time, photo, outcome |
| Schemes | Offer in large type to show the retailer, each shop's progress, send on WhatsApp |
| Purchases | Orders taken and bills; new order with stock, GST, scheme hints and credit limit warning |
| Receipts | Collect by cash, UPI, cheque or bank; oldest bill first; cash to hand over |
| My day | Map and timeline of the day's visits, end day |

**Location is read only** when the person starts or ends the day, checks in or out, or saves a shop. No background tracking.
**Offline:** everything is saved on the phone first and sent in order when there is signal. Each entry carries a
`client_ref`, so sending twice never makes two records.

## Commands

| Command | Does |
|---|---|
| `npm run dev` | Browser version on port 3044 |
| `npm test` | Logic and sync tests |
| `npm run build` | Builds the screens and copies them into the Android and iOS projects |
| `npm run android` / `npm run ios` | Opens Android Studio / Xcode |

`VITE_API_URL` sets the ERP address (default: the dev server, which shares the production database). `VITE_MAP_TILES` sets the
map source. See `.env.example`.

## What changed from capacitor-native-wrapper

- Capacitor 5 → 8, and Android target 35 → 36: Google Play does not accept new apps below 36 since 31 Aug 2026.
- The screens are inside the app instead of a website address, so it opens without signal. `APP_URL` still works for tests.
- Permissions cut to location and internet. Microphone, storage, media and background location are gone.
- App ID `com.agrohands.fieldsales`. It cannot be changed after the first Play Store release.

## Before the first release

1. Approve and build the ERP side ([docs/ERP_PLAN.md](docs/ERP_PLAN.md)), then test with one test shop.
2. Create the Play signing key and keep it outside this repo.
3. Choose a paid map tile service: OpenStreetMap's free tiles are not meant for a commercial fleet.
4. Publish a privacy policy that covers staff location, and fill in Play's data safety form.
5. Check on real low-cost Android phones, outdoors.
