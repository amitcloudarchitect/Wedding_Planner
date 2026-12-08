# Aditi & Shivesh · Vivah

A wedding planner for the family. It runs in the browser and keeps every edit in local storage on that phone or computer. There is no account and no server.

The first visit is already filled in: the couple and the ceremony from the online card, Siddhant from the Siddhant card, and the guest households from the planning spreadsheet.

## Run

```bash
npm install
npm run dev
```

Open the address Vite prints. Use a phone-width window if you want to see the layout the family will use.

Download a backup from the footer if you want a copy outside the browser. Reset puts the original lists back.

Edits stay in the browser that made them. The hosted site serves the same first-visit lists to everyone, and each phone keeps its own changes.

## Cloud Run

The container listens on port 8080, or on `PORT` when Cloud Run sets it.

The image listens on `PORT` (8080 by default). `npm start` serves the built site, which is what Cloud Run buildpacks launch. The Dockerfile does the same build on Debian so Vite's native binary is available.

```bash
gcloud run deploy weddingplanner --source . --region europe-west1 --allow-unauthenticated
```

Point the Cloud Run trigger at the branch that contains this app. `main` is still only a README, so a build of `main` has nothing to compile.
