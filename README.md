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

```bash
gcloud run deploy wedding-planner --source . --region REGION --allow-unauthenticated
```
