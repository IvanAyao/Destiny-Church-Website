# Destiny Church Website Redesign

A clickable, fully responsive prototype of the new Destiny Church website, designed for students, campus ministry and young professionals.

**Tester link:** https://ivanayao.github.io/Destiny-Church-Website/

## Pages

| Page | File | What works |
|---|---|---|
| Home | `index.html` | Service times, ministry cards, latest message, event RSVPs |
| About | `About.html` | Values / beliefs / story tabs, pastors & staff |
| Watch | `Watch.html` | Auto-synced YouTube videos, embedded player, search, category filter |
| Connect | `Ministries.html` | Life-stage filter, volunteer sign-up |
| Students of Destiny | `Students.html` | Campus finder, parent FAQ, sign-up form |
| Young Professionals | `Professionals.html` | Area tabs, save-a-seat, story carousel |
| Life Groups | `LifeGroups.html` | Group finder with filters, join request |
| Events | `Events.html` | Category filter, RSVP |
| Locations | `Locations.html` | Region filter, location details |
| Plan Your Visit | `Visit.html` | 2-step visit booking, FAQ |
| New Believers | `NewBelievers.html` | 4-week journey tabs, decision form |
| Give | `Give.html` | One-time/monthly giving flow with receipt |
| Contact & Prayer | `Contact.html` | Message and prayer request forms |
| Stories | `Stories.html` | Category filter, load more, article view |

`Header.html` and `Footer.html` are shared components loaded by every page.

## Notes for testers

- This is a **prototype**: forms show a success message but do not send data anywhere yet.
- Text in **[brackets]**, staff names, sermon titles, events, testimonies and numbers are **placeholder content** to be replaced with real details.
- Photos are free stock images from [Unsplash](https://unsplash.com) (Unsplash License) and should be swapped for real church photos.

## YouTube auto-sync

The Watch page and the home page's "Latest message" pull straight from the
[Destiny Church PH YouTube channel](https://www.youtube.com/@DESTINYCHURCHPH), so
new services never need to be uploaded to the website.

- `scripts/sync-youtube.mjs` reads the channel's public feed (no API key) and writes `data/videos.json`.
- `.github/workflows/deploy.yml` runs it **every 3 hours** (and on every push), commits any new videos, and redeploys GitHub Pages.
- Videos are grouped by their title, e.g. `November 29, 2026 | 10AM Sunday Service | Give Thanks` becomes a *Sunday Services* video titled *Give Thanks*.
- To sync right away: **Actions → Sync YouTube and deploy site → Run workflow**.
- YouTube's feed lists the 15 most recent uploads; "See all videos on YouTube" links to the full channel.

## Running locally

The pages load the shared header and footer with `fetch`, so open them through a local web server rather than double-clicking:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## How it's built

Plain static HTML, no build step. Each page holds its markup in a `<template>` and a small logic class; `assets/dc-runtime.js` renders it with React 18 (bundled in `assets/vendor/`, MIT licensed). Fonts come from Google Fonts (Plus Jakarta Sans).
