# DatePe Photo Studio

AI-assisted, local-first photo presentation prototype. No account, API key, database, paid dependency or deployment is required.

## Run

Requires Node.js 20 or newer. No package installation needed.

```sh
npm test
npm start
```

Open http://127.0.0.1:4173. Choose one JPG/PNG/WebP, complete the two safety/permission checks, and analyze. All numerical quality points are measured automatically. Choose three to compare after confirming permission and the supplied same-person relationship. Export text or JSON reports. Clear photos to release image references. No persistent browser storage is used. First use loads a bundled local model/runtime (about 15MB).

## Architecture and engineering reference

This README is AI-generated engineering documentation, **not the candidate's final write-up**. The employer explicitly prohibits AI assistance for that write-up. Do not copy this as a first-person account of your decisions.

- `public/app.js`: upload validation, browser decoding, checks, rendering, report downloads and comparison.
- `public/vision.js`: local MediaPipe Tasks Vision 1.4.0 / BlazeFace short-range inference, strongest face ROI, fixed-size 64px patch and non-face background measurements. CPU, no external inference API. No identity embeddings or matching.
- `public/reference.js`: attributed real NASA photograph with controlled degradations and edge cases; not a candidate dating profile.
- `public/scoring.js`: deterministic pure measurement, weighted scoring, safety gates, ranking and report generation.
- `server.mjs`: loopback-only static host; no image endpoint. CSP allows only same-origin model loads and WASM compilation, not arbitrary external connections. Photos remain in browser memory; no EXIF upload or persistent storage.
- `test/`: unit and HTTP integration tests.

### Rubric

Version 2: clarity 25, lighting 15, resolution 15, framing 20, face-region visibility 20, background 5. All 100 numerical points derive from measured pixels/geometry, not quality dropdowns. Model face count/box confidence is independently checked by rules: multiple faces cannot be recommended as a main photo; no face, model failure or confidence below .70 requires review. The detector threshold is .65. A no-face result is not proof of no person.

Face detail is Laplacian variance divided by contrast variance on a standardized 64px ROI. Lighting uses extreme clipping, not average brightness. Resolution considers original image and face pixels. Framing uses relative face size, top margin and in-frame coverage; face boxes do not describe full head/hair boundaries. Background is a low-weight edge-density proxy outside the detected face rectangle, not semantic scene analysis. Clarity can be fooled by noise, texture and editing; threshold choices are uncalibrated. See scoring.js for exact transparent formulas. Points are rounded to one decimal before the overall displayed score is calculated, so the breakdown reproduces the total.

Every factor exposes its contribution, evidence source and targeted improvement. Safety flags or a nonrepresentative/unpermitted photo override the publish verdict. Unknown safety/authenticity requires review. High scores do not override these gates. Blocked photos are excluded from comparison; ties share ranks. Ratings measure presentation, never attractiveness or personality.

### Research consulted, 17 December 2026

- Bumble photo guidance: https://bumble.com/en-us/the-buzz/bumble-photo-tips
- Bumble's non-sensitive photo-feedback approach: https://support.bumble.com/hc/en-us/articles/32422047589277-Receiving-feedback-on-your-photos

These support clarity, recency, clear main subject and avoiding ambiguity. They **do not** validate our weights, thresholds or a promised increase in likes. No claims about attractiveness, identity, age, gender or skin tone are generated. Neutral expressions, eye contact, assistive devices and cultural dress are not scored.

### Known limitations to discuss honestly

Detection is probabilistic, not identification. It can miss faces or count false positives. Recency, dating-profile consent, harmful content, sunglasses and other occlusions are not automatically verified. Expression and eye contact are not scored; looking away or a neutral expression is not a defect. Sharpness can be fooled by texture, noise and compression; highlights can be artistic. No demographic fairness or production moderation study has been done. Reference variants test one real source photograph, not population accuracy. Test references should use unknown authenticity so they are not presented as approved dating profiles. Model/runtime licenses and photo attribution are in public/THIRD-PARTY.md.

## Verified version 2 regression

The live browser ran one public-domain real portrait and five controlled variants. Original 9.1/10; 2px blur 6.6; RGB gain 1.5 with clipping 7.5; two-copy group composite 7.4 (not a solo recommendation); blank no-face control not scored; 96px downsample 6.0. All references keep authenticity unknown, so these are quality tests, not approved dating profiles. Exported JSON is in `artifacts/real-photo-*-evidence.json`; the current rules replay every exported factor and verdict in automated tests. These tests validate regression paths, not model accuracy across a population. Actual local file-chooser upload, text/JSON download and a 390px mobile viewport were also checked. No horizontal overflow was observed.

Run `npm test`: 22 unit, HTTP and exported-evidence replay tests. Browser model inference was exercised manually through the connected browser; these Node tests do not rerun model inference. Bundled asset checksums: model SHA256 `b4578f35940bf5a1a655214a1cce5cab13eba73c1297cd78e1a04c2380b0152f`; source image `88431cd9653ccd539741b555fb0a46b61558b301d4110412b5bc28b5e3ea6cb5`. Report generator `scripts/make_sample_report.py` renders the actual downloaded evidence using ReportLab; it is a product report, not the candidate's personal write-up.

## Submission checklist

- Real-photo references are engineering tests only. For candidate-specific evaluation, use your own authorized photo and keep it outside Git. Do not claim source-publication rights establish dating-profile permission or recency.
- Record your screen yourself, showing upload, checks, verdict, score, reasons and actionable improvements. No microphone recording or interview was started by the agent.
- Download the sample report from your actual run. Bonus: compare three authorized photos and show the reasons for their ordering.
- Write the final 1-2 page explanation yourself, without AI, as the assignment requires. Be prepared to explain the code and change a rule live without AI.
- Send the requested artifacts to the recruiter after your review. No code publication, recruiter email or submission is performed automatically.

The received PDF says "within 24 hours" but does not establish an absolute receipt-time deadline. Confirm that against your actual recruiter message.
