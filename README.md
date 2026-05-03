# CryoHub AI Results Simulator MVP

This is the V2 MVP: a Webflow-friendly front end plus a small Node/Express backend that sends the client photo to Replicate for realistic image editing.

## Why there is a backend
Do not put your Replicate API key in Webflow. The browser uploads the photo to your private backend, and the backend calls Replicate.

## Local setup

```bash
npm install
cp .env.example .env
# add your Replicate API token to .env
npm start
```

Open http://localhost:3000

## Deployment

Deploy this folder to Render, Railway, Fly.io, or Vercel/Netlify with a Node server.
Set environment variables:

- `REPLICATE_API_TOKEN`
- `REPLICATE_MODEL` (start with `black-forest-labs/flux-kontext-pro`, then test alternatives)

## Webflow setup

Option A: Link to the deployed app directly from Webflow.

Option B: Embed it in Webflow:

```html
<iframe src="https://YOUR-APP-URL" width="100%" height="900" style="border:0;border-radius:24px;"></iframe>
```

## Model note
Different Replicate image-editing models use different input names. If your chosen model errors, open the model page on Replicate, check the API tab, and adjust the `input` object in `server.js`.

## Consent note
Get client consent before taking/uploading photos. Use this as a visual estimate only, not a guaranteed result.
