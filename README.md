# DatePe Photo Studio

AI-assisted, local-first photo presentation prototype. No account, API key, database, paid dependency or deployment is required.

## Run

Requires Node.js 20 or newer. No package installation needed.

```sh
npm test
npm start
```

Open http://127.0.0.1:4173. Choose one JPG/PNG/WebP, complete seven explicit reviewer checks, and analyze. Choose three to compare them after confirming permission and the supplied same-person relationship. Export text or JSON reports. Clear photos to release image references. No persistent browser storage is used.

## Architecture and engineering reference

This README is AI-generated engineering documentation, **not the candidate's final write-up**. The employer explicitly prohibits AI assistance for that write-up. Do not copy this as a first-person account of your decisions.

- `public/app.js`: upload validation, browser image decoding, 512px analysis canvas, checks, rendering, report downloads and comparison.
- `public/scoring.js`: deterministic pure measurement, weighted scoring, safety gates, ranking and report generation.
- `server.mjs`: loopback-only static host; no image endpoint. CSP blocks outbound fetches. Images remain in browser memory; no face embeddings, EXIF upload or identity matching.
- `test/`: unit and HTTP integration tests.

### Rubric

Clarity 25, lighting 20, resolution 15, framing 15, visibility 20, background 5. Of 100 points, 75 come from the reviewer's explicit checks. Only 25 are pixel-derived: dimensions 15, central-crop Laplacian sharpness 5, highlight clipping 5. The small heuristic weights prevent background texture or lighting statistics from dominating a subject's presentation. Global darkness is deliberately not penalized. Thresholds are prototype design assumptions, not experimentally calibrated dating-success predictions.

Every factor exposes its contribution, evidence source and targeted improvement. Safety flags or a nonrepresentative/unpermitted photo override the publish verdict. Unknown safety/authenticity requires review. High scores do not override these gates. Blocked photos are excluded from comparison; ties share ranks. Ratings measure presentation, never attractiveness or personality.

### Research consulted, 17 December 2026

- Bumble photo guidance: https://bumble.com/en-us/the-buzz/bumble-photo-tips
- Bumble's non-sensitive photo-feedback approach: https://support.bumble.com/hc/en-us/articles/32422047589277-Receiving-feedback-on-your-photos

These support clarity, recency, clear main subject and avoiding ambiguity. They **do not** validate our weights, thresholds or a promised increase in likes. No claims about attractiveness, identity, age, gender or skin tone are generated. Neutral expressions, eye contact, assistive devices and cultural dress are not scored.

### Known limitations to discuss honestly

This is reviewer-assisted, not autonomous semantic vision. It cannot verify a face, subject count, recency, permission or harmful content from pixels. Sharpness can be fooled by texture and compression; highlights can be a valid artistic choice. No demographic fairness evaluation or production moderation study has been done. No model/API is called; do not describe these checks as AI detections. A vision service could be added later with explicit photo-processing consent, structured non-sensitive observations, uncertainty handling and independent rule validation.

## Submission preparation

- Use a real photo you have permission to analyze; keep it outside Git. The built-in synthetic illustrations are only workflow fixtures, not real-photo evaluation or a fairness benchmark.
- Record your screen yourself, showing upload, checks, verdict, score, reasons and actionable improvements. No microphone recording or interview was started by the agent.
- Download the sample report from your actual run. Bonus: compare three authorized photos and show the reasons for their ordering.
- Write the final 1-2 page explanation yourself, without AI, as the assignment requires. Be prepared to explain the code and change a rule live without AI.
- Send the requested artifacts to the recruiter after your review. No code publication, recruiter email or submission is performed automatically.

The received PDF says "within 24 hours" but does not establish an absolute receipt-time deadline. Confirm that against your actual recruiter message.
