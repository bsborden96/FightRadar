# Sites Vinext starter

Edit `app/page.tsx` to get started. The shadcn/ui components under `components/ui/` are ready to use with Tailwind. Vinext serves the app through the Worker in `worker/index.ts`. The starter needs Node.js 22.13 or newer.

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.

## FightRadar email authentication

Enable Email/Password in a Firebase project on the Spark plan. Set the backend runtime environment values `FR_FIREBASE_API_KEY` (Firebase Web API key) and `FR_FIREBASE_PROJECT_ID` (project ID), then redeploy. The website sends email/password credentials directly to Firebase; it exchanges only a verified Firebase ID token for an existing FightRadar session. Enable email verification and password reset templates, add the production domain if necessary, and test both with a non-team email. No passwords are stored by FightRadar.

### Fighter directory
The historical fighter identity and tale-of-the-tape index is assembled from UFCStats public factual athlete data, as collected in the daily CSV snapshots at https://github.com/Greco1899/scrape_ufc_stats (fighter details and fighter TOTT CSVs). It includes former athletes and prospects, not a declaration of current UFC contracts. The current roster and official UFC athlete lookups supplement the historical index; official profiles are used for career records when available.

### Historical UFC results
The bundled historical fight index uses recorded fight-result facts from UFCStats, compiled using the public [UFCStats scrape archive](https://github.com/Greco1899/scrape_ufc_stats). This is a static snapshot, not a live or exhaustive MMA or boxing career database.
