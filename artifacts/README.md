# Version 2 real-photo regression evidence

`real-photo-quality-evidence.json` and `real-photo-edge-evidence.json` were downloaded from the deployed version 2 browser app on 17 December 2026. The real source is a public-domain NASA reference portrait, not a candidate dating profile. Numerical measurements came from actual local BlazeFace inference and pixels, not manually selected quality levels. Human checks: safety clear after visual inspection, authenticity/recency unknown. No reference photo was approved for dating publication.

Original 9.1, controlled 2px blur 6.6, clipped highlights (RGB gain 1.5) 7.5, two-copy head-and-shoulders group composite 7.4 (two detections, not a solo recommendation), blank no-face control not scored, 96px downsample 6.0. Every exported score, factor and verdict replays through current code in `test/reference-evidence.test.mjs`. These are small regression checks, not independent accuracy or demographic fairness validation. Source and licenses: `public/THIRD-PARTY.md`.

Older synthetic v1 outputs may remain locally for history but are superseded and excluded from the release archive. Do not use their scores as version 2 evidence. The real-photo sample PDF is generated from the two version 2 JSON files. None of these engineering artifacts substitutes for the candidate's personal AI-free write-up.
