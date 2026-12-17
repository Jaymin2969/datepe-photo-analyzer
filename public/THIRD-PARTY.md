# Third-party assets

MediaPipe Tasks Vision 1.4.0, Apache-2.0. Vendored unmodified from npm @mediapipe/tasks-vision@1.4.0. LICENSE and NOTICE are beside vision_bundle.mjs. Runtime and model are same-origin; user photos are not sent to Google.

BlazeFace short-range float16 v1 model: https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite
Documentation: https://ai.google.dev/edge/mediapipe/solutions/vision/face_detector
Detection only; no face recognition, identification or embeddings. Six keypoints are model output but this prototype uses only boxes/confidences.

Real photograph: NASA public-domain reference portrait (astronaut.png), obtained from scikit-image v0.25.2. Source: https://raw.githubusercontent.com/scikit-image/scikit-image/v0.25.2/skimage/data/astronaut.png
Provenance and public-domain notice: https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut
This is an attributed engineering reference, not a dating profile, endorsement or claim of recency/consent for dating use. Variants: original, CSS canvas 2px blur, RGB gain 1.5 with clipping, two-copy head-and-shoulders group composite, blank no-face control, 96px downsample. Earlier severe 6px blur / gain 2.2 trials caused no detections and motivated withholding unverified scores rather than inventing low quality ratings.

No real-photo upload is required to try reference tests. These are controlled regression checks of one source image, not representative real-world model validation or a fairness study.
