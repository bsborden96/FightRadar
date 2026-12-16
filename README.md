# FightRadar

FightRadar is an independent UFC and major professional boxing tracker.

**[Open FightRadar](https://bsborden96.github.io/FightRadar/)**

## Features

- Upcoming fights, event cards, calendar and results.
- Fighter profiles, career records, tale of the tape and professional rankings.
- Championship, interim, vacant and unification title indicators.
- Automatic fighter-specific event colors.
- UFC round updates when live data is available.
- Discord bot starter in `bot/`.

## Development

Requires Node.js 22.13+ and npm.

```sh
npm run install:ci
npm run dev
```

Use `npm run build` to build the application and `npm start` to serve the built Worker locally. The app depends on server-side API routes, so the GitHub Pages frontend uses the separately hosted public JSON API. To rebuild the frontend run `npx vite build --config vite.pages.config.ts` and publish `pages-dist/` to the `gh-pages` branch. Data updates independently of the frontend.

See [bot/README.md](bot/README.md) for the Discord bot configuration. Do not commit Discord tokens or other credentials.

## Data and availability

Schedules, records, rankings and results depend on the available source feeds and may be incomplete or delayed. Boxing round clocks are not currently connected. Discord bot hosting and activation require separate configuration.

FightRadar is not affiliated with the UFC, boxing sanctioning bodies, or promoters. Fighter photos and third-party data retain their respective owners' rights; photo credits appear in the application. Public access to this repository does not grant a license to third-party material. No open-source license has been selected.



## FightRadar email authentication

Enable Email/Password in a Firebase project on the Spark plan. Configure the backend runtime values `FR_FIREBASE_API_KEY` (Firebase Web API key) and `FR_FIREBASE_PROJECT_ID` (project ID), then redeploy the backend. FightRadar sends credentials directly to Firebase and exchanges only a verified Firebase ID token for a session. No passwords are stored by FightRadar. Test verification and recovery using a regular email address.
