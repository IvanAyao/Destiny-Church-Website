# Destiny Church Website Redesign

A clickable, fully responsive prototype of the new Destiny Church website, designed for students, campus ministry and young professionals.

**Tester link:** https://ivanayao.github.io/Destiny-Church-Website/

## Pages

| Page | File | What works |
|---|---|---|
| Home | `index.html` | Service times, ministry cards, latest message, event RSVPs |
| About | `About.html` | Values / beliefs / story tabs, pastors & staff |
| Watch | `Watch.html` | Player, sermon search, series filter |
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

## Running locally

The pages load the shared header and footer with `fetch`, so open them through a local web server rather than double-clicking:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## How it's built

Plain static HTML, no build step. Each page holds its markup in a `<template>` and a small logic class; `assets/dc-runtime.js` renders it with React 18 (bundled in `assets/vendor/`, MIT licensed). Fonts come from Google Fonts (Plus Jakarta Sans).
