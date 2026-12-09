<div align="right">

**English** · [Bahasa Indonesia](README.id.md)

</div>

# Lapangin: court booking, dynamic pricing, membership and tournaments for a sports venue

[![Vue.js](https://img.shields.io/badge/Vue.js-4FC08D?style=flat-square&logo=vuedotjs&logoColor=white)](#tech-stack)
[![Quasar](https://img.shields.io/badge/Quasar-1976D2?style=flat-square&logo=quasar&logoColor=white)](#tech-stack)
[![Hono](https://img.shields.io/badge/Hono-E36002?style=flat-square&logo=hono&logoColor=white)](#tech-stack)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)](#tech-stack)
[![MQTT](https://img.shields.io/badge/MQTT-660066?style=flat-square&logo=mqtt&logoColor=white)](#tech-stack)
[![ESP32](https://img.shields.io/badge/ESP32-E7352C?style=flat-square&logo=espressif&logoColor=white)](#tech-stack)
[![WhatsApp](https://img.shields.io/badge/WhatsApp-25D366?style=flat-square&logo=whatsapp&logoColor=white)](#tech-stack)

Lapangin manages one sports venue (futsal, badminton or padel): schedules per court per hour, peak-hour pricing, booking and deposits, membership, tournaments, equipment rental and occupancy. Players see free slots per court, book and pay a deposit. The system locks the slot, sends reminders and manages rescheduling and no-shows. The manager watches occupancy on a dashboard, runs tournaments with automatic brackets and optionally switches the court lights on by schedule.

**Product form:** a hybrid mobile app (Android and iOS) for players, a web dashboard for managers and a backend service. Players book from phones in the evening rush; the manager and cashier work on a laptop or tablet at the front desk.

## Table of contents

- [Background](#background)
- [Roles and permissions](#roles-and-permissions)
- [Features](#features)
- [Benefits](#benefits)
- [Design reference](#design-reference)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Data model](#data-model)
- [Key flows](#key-flows)
- [Security and reliability](#security-and-reliability)
- [Testing](#testing)
- [Development phases](#development-phases)
- [Customization](#customization)
- [Status](#status)
- [Getting started](#getting-started)
- [Author](#author)

## Background

Booking by chat produces double bookings, unfilled idle hours, forgotten deposits and players who vanish without notice (no-shows). Tournaments are run on paper and equipment rental goes unrecorded. The manager does not know which hours are profitable, or whether the one empty slot at 14:00 on a Tuesday is a pricing problem or a marketing problem.

Players are used to booking by phone and will pay up front when the slot is certain. Quiet hours can be filled with dynamic pricing and memberships, while tournaments bring new players and extra income. A booking system earns its keep by being correct in the few moments that matter: two people tapping the last slot, a payment arriving twice, a court closed by rain.

## Roles and permissions

One client per installation (one venue), not multi-tenant. A venue with several courts is normal and is not multi-tenancy; several separate businesses would be an open question for the owner. Roles are access control inside one venue, enforced on the server. Hiding a menu in the app is never the control.

| Role | Who | Can | Cannot |
| --- | --- | --- | --- |
| **Owner** | The venue owner | Everything: courts, prices and rules, holidays, memberships, refunds and pardons, reports and revenue, users, integrations, backups, audit log | Delete or edit the audit log |
| **Manager** | Venue manager | Manage the schedule, close courts, set prices within the owner's limits, approve refunds up to a limit, create tournaments and memberships, see reports | Manage users and integrations, change deposit and cancellation policy, see the audit log's security entries |
| **Cashier** | Front-desk staff | Create and edit bookings, take on-site payments, mark arrival and no-show, rent equipment, trigger the lights manually, see today's schedule | See revenue reports, change prices, refund above the limit, close a court |
| **Tournament staff** | Referee or event helper | See assigned tournaments and matches, enter and correct scores (with an audit trail), mark walkovers | See payments, bookings of normal players, or other tournaments' admin settings |
| **Player** | The customer using the app | See free slots, book, pay, reschedule and cancel within the rules, join a tournament, see own history, memberships and attendance score | See other players' data or other bookings, change a price, mark own no-show as paid |
| **Public visitor** (no login) | Anyone | See the venue, courts, public prices and tournament brackets that are marked public | Book, or see any player's data |

Sensitive actions (refund, pardon of a no-show, score correction after finish, manual price override, closing a court with existing bookings, manual light command) require a stated reason and are always written to the audit log with who, what, why and when.

## Features

**Courts and schedule**
- Courts with a type (vinyl, synthetic grass, glass, hard court), a sport, a capacity and opening hours per day, including different hours on weekends and holidays.
- Hourly (or 30-minute) slots with a minimum duration; consecutive bookings by the same player merge into one block and a gap of less than one slot between bookings can be blocked by rule so no unsellable fragments are left.
- A court that is shared by sports (for example a hall marked out for badminton or futsal) blocks the overlapping courts when one is booked.
- Closing a court for maintenance, rain or an event; affected bookings are offered a move to another court of the same type or a full refund, and every affected player is notified.
- A temporary slot lock (for example 10 minutes) while the player pays; it expires if unpaid so the slot reopens, and the player sees a countdown.
- Slots are stored in the venue's time zone with explicit start and end instants, so a booking that crosses midnight is handled as one block.

**Dynamic pricing**
- A base price per court with multipliers for peak hours, weekends and holidays from an editable calendar.
- Automatic quiet-hour discounts down to a floor set by the manager, and last-minute discounts for slots that start soon and are still empty.
- The price is locked at booking time; a rate change never alters existing bookings, and the breakdown (base, multiplier, discount, equipment) is stored on the booking.
- Member prices and promo codes with validity and use limits; rules do not stack unless the rule says so, and the winning rule is shown.
- Prices are integer rupiah, and rounding follows a configured policy.

**Booking and deposit**
- A percentage deposit or full payment; the rest is paid on site and recorded by the cashier with the method.
- Payment is confirmed through signed, idempotent notifications; a booking with a duplicate notification is not charged twice, and a payment that arrives after the lock expired is refunded or the slot re-offered if it is still free.
- Group bookings with split payment: a payment link per member and a deadline; if incomplete the booking is cancelled by rule and payments are refunded.
- Booking on behalf of a player by the cashier (walk-in or phone), with a phone number as the minimum identity.
- A player cannot hold more than a configured number of unpaid bookings at once, to stop slot hoarding.
- A confirmation with a code that the cashier can scan at arrival.

**Rescheduling, cancellation and no-shows**
- Free rescheduling up to a cut-off (for example 6 hours before), after which a fee applies or it is refused; a reschedule to a more expensive slot charges the difference and to a cheaper one does not refund it unless the rule says so.
- Tiered cancellation: full, partial or no refund by time before the start; a refund goes back by the original method or as venue credit.
- A court closure or weather cancellation by the venue is always a full refund or free move.
- A no-show is marked by the cashier after a grace period (for example 15 minutes); the deposit is forfeited and the slot resold if enough time remains.
- An attendance score per player; repeated no-shows require full payment up front, and the owner may pardon a case with a reason.

**Membership**
- Packages (hours per month, rate discount, booking priority, advance-booking window) with a validity period.
- Hour quota expires or partly rolls over by package rule; freezing is limited in count and length.
- A fixed weekly booking; if it clashes with a closure or a holiday a replacement time is offered, and skipped sessions follow the package rule.
- Quota is used when a session is completed, not when it is booked; a cancelled or no-show session follows the cancellation rule.

**Tournaments**
- Knockout, group then knockout, and league formats; teams or individuals with a registration limit, a deadline and a fee.
- The bracket and match schedule are generated automatically (including byes for odd numbers and seeding) and block the relevant court slots; a clash with an existing booking is shown before the bracket is locked.
- Scores are entered by staff or a referee; the bracket updates itself and a wrong score can be corrected with an audit trail, rolling back the matches that depended on it.
- A participant withdrawing before the bracket locks is replaced from the waiting list; afterwards the opponent wins by walkover.
- A public bracket page that can be shared, and results and standings for leagues and groups with tie-break rules.
- Prize and fee records per tournament, so the venue sees what a tournament earned.

**Equipment rental, lights and reports**
- Rental of rackets, balls, bibs and shoes with daily stock, added to the booking or paid on site; an item not returned or damaged is recorded with a charge.
- Optional IoT lights: a relay switches on a few minutes before a booking and off afterwards; if the device does not respond the cashier is told to switch on manually. Back-to-back bookings keep the lights on.
- Reports: occupancy per hour and per court, revenue by type (court, equipment, membership, tournament), no-show rate, cancellation rate, deposit forfeits and membership usage; CSV export.
- A daily summary the owner can send to their own WhatsApp.

**Notifications**
- Confirmation, reminder (the day before and a few hours before), reschedule and cancellation notices, "your waiting-list slot is open", and tournament schedule changes.
- WhatsApp links or an adapter, and push in the app; a failed channel is retried and falls back to the next, and the booking never depends on a message arriving.

**Administration**
- Holidays and closure calendar, deposit and cancellation policy, message templates and integrations, all from the dashboard.
- Daily backup with retention and a documented restore; an immutable audit log filtered by user, action and date.

## Benefits

**For the owner:** idle hours filled, no-shows controlled, extra income from tournaments and equipment rental, and real occupancy data.

**For players:** a certain slot, transparent prices, clear rescheduling and easy-to-join tournaments.

## Design reference

Follows `../../refrensi-design/mobile/mobile-padelisto-tournament.png`. What the image shows: an illustrated welcome screen with a rounded white card and a black "Continue" button, a login screen with icon fields, a black button and social login, and a "Discover" screen with live-match cards, tournament cards with a cover image and club badge, a row of small statistics (Category, Team, Match), a round black add button and a four-tab bottom bar (Discover, Tournaments, Prize, Profile) with a blue-purple accent. Used for Lapangin: the bottom bar becomes Schedule, Booking, Tournaments and Profile, tournament cards and small statistics for the bracket, and blue pill chips for booking status.

## Architecture

```mermaid
flowchart LR
    A["Quasar/Capacitor app<br/>players"] --> D["Hono API (Node.js)"]
    B["Web dashboard<br/>managers"] --> D
    D --> E[("PostgreSQL")]
    D --> F["SSE<br/>live slots"]
    D --> G["Job queue"] --> H["Payment, WhatsApp adapters"]
    D -- "MQTT" --> I["Light relay (optional)"]
```

## Tech stack

Players use Android and iOS phones, while managers work on the dashboard. Load peaks at evening booking hours and weekends, and one slot must never sell twice.

| Layer | Technology | Why |
| --- | --- | --- |
| App and dashboard | Vue with Quasar, wrapped by Capacitor | One codebase for Android, iOS and the web dashboard, so a small team is enough. |
| Backend | Hono, run on Node.js in the skeleton (Bun is possible later) | Fast and light on a small server for evening booking spikes. The skeleton uses Node.js because Bun is not installed on the development machine; Hono runs on both. |
| Database | PostgreSQL, one database per client | Row locks and constraints prevent double slots; not multi-tenant. |
| Live updates | Server-sent events | Players see a slot change when someone else books, without reloading. |
| Scheduled jobs | A PostgreSQL-based queue | Slot-lock expiry, reminders and light commands without Redis. |
| Lights IoT | MQTT to an ESP32 relay (optional) | Cheap, tolerant of dropouts and switchable off by configuration. |
| Integration | Payment and WhatsApp through adapters | Can be switched off by configuration. |
| Tests | Vitest (backend and frontend) | Fast, repeatable tests in CI. |

## Data model

Player, Court, OpeningHours, PricingRule, Slot, Booking, Payment, SplitPayment, Membership, MemberQuota, Tournament, Team, Match, Score, Equipment, EquipmentRental, LightCommand, Notification, AttendanceScore, User, Role, AuditLog.

## Key flows

- **Booking:** slot chosen, `locked` (temporary), `awaiting payment`, `confirmed`, `in progress`, `done`. Branches: `expired` (slot released), `cancelled` (tiered refund), `rescheduled`, `no-show` (deposit forfeited, slot resold if possible).
- **Payment:** notification received, signature checked, matched by its idempotency key, booking updated once; a late payment after expiry goes to a refund or re-offer.
- **Tournament:** `registration`, `bracket locked`, `running`, `finished`; a score correction recomputes the dependent matches.
- **Lights:** command queued, sent by MQTT, acknowledged or failed; a failure tells the cashier to switch on manually.
- All status changes are written to the audit log.

## Security and reliability

- Access rights per role are checked on the server; player contact data is minimal.
- Database constraints (an exclusion constraint on court and time range) prevent two bookings on the same slot even in a race.
- Payment notifications have their signature verified and are idempotent.
- Light commands are authenticated and are never the only way to switch the lights on.
- Money is stored as integer rupiah, never floating point.
- Rate limiting on public booking, registration and login.
- Encrypted daily PostgreSQL backup, with regular restore tests.

## Testing

- Unit tests for dynamic pricing, tiered refunds, reschedule price difference and membership quota.
- A concurrency test for the last slot booked at once, and for a payment arriving twice.
- Slot-lock expiry and a payment that arrives after it.
- Bracket generation for odd and even participant counts, byes, withdrawals and score corrections.
- Booking flows to completion including rescheduling, cancellation and no-shows.
- Permission tests for every role against every sensitive endpoint.
- The app on a slow network, and a connection lost mid-payment.
- Device tests for the light relay including disconnects.

## Development phases

1. Courts, schedule, booking and deposit.
2. Dynamic pricing, rescheduling, no-shows and equipment rental.
3. Membership, fixed bookings and occupancy reports.
4. Tournaments with automatic brackets and IoT light integration.

## Customization

Business name, logo, colours, court types and count, opening hours, rates and multipliers, the holiday calendar, deposit and cancellation policy, membership packages, tournament formats and message templates, through configuration, not by editing core code.

## Status

The project skeleton is installed and builds: a Hono API on Node.js (`backend/`) and a Quasar application (`frontend/`) with passing starter tests and CI. The database layer, Capacitor wrapping and features are not implemented yet.

## Getting started

### Requirements

- Node.js 24+ and npm
- PostgreSQL 16+ (needed once the database layer is added; not needed to run the skeleton)

### 1. Backend (API)

```bash
cd backend
npm install
cp .env.example .env
npm run dev                # http://localhost:3000  (health check: /health)
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                # address is printed by Quasar (port 9000 by default)
```

### Tests

```bash
cd backend && npm test && npm run typecheck && npm run build
cd frontend && npm test && npm run typecheck && npm run build
```

### Deployment

Build the dashboard with `npm run build` and serve `frontend/dist/spa` as static files; run the API with Node.js behind Nginx and a PostgreSQL database. Containerisation is done by hand on the VPS and is not part of this repository.

## Author

**Rizky Eka Haryadi**  
[GitHub](https://github.com/Rizky28eka) · [LinkedIn](https://www.linkedin.com/in/rizky28eka/) · [Portfolio](https://heyeka.io)
