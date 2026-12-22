# 7Meals

Family dinner planner. A group shares one weekly dinner calendar, a grocery list tied to those dates, and a chat for deciding what to cook. Breakfast and lunch are not part of the plan.

## Run it

MongoDB needs to be listening on `127.0.0.1:27017`. This project includes Docker Compose, or you can use a local MongoDB install.

```bash
npm run db
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Google sign-in

In Google Cloud, create an OAuth client and set the redirect URI to:

`http://localhost:3000/api/auth/callback/google`

Put the client id and secret in `.env.local` as `AUTH_GOOGLE_ID` and `AUTH_GOOGLE_SECRET`.

## Sample family

With `ALLOW_DEMO_LOGIN=true`, the landing page can open the Chen family as Maya or Alex. They already share a week of dinners, a grocery list, and a short chat. Use **Switch to Alex / Maya** in the header to see the same plan from the other person.
"# Seven_meals" 
