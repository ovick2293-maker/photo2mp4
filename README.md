# Photo2MP4

A small Russian-language web app that animates an uploaded photograph into an MP4 using fal.ai Kling image-to-video.

## Run locally

1. Install Node.js 20+.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and set `FAL_KEY`.
4. Run `npm start` and open http://localhost:3000.

Get an API key from [fal.ai](https://fal.ai/dashboard/keys). Keep it server-side; never commit it to GitHub or expose it in browser code.

## Deploy

Deploy as a Node web service on Render:
- Build command: `npm install`
- Start command: `npm start`
- Environment variable: `FAL_KEY` (add it in Render dashboard; do not put the value in this repository).

The app accepts JPG, PNG and WEBP images up to 20 MB. Generation uses `fal-ai/kling-video/v3/standard/image-to-video`; charges are billed by fal.ai based on model duration and pricing. Generated video is returned as an MP4 URL.

## Privacy

The uploaded image is sent to fal.ai for generation. Do not upload images unless you have permission from the people shown.
