# Canopy Relay

[Dashboard](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/) · [Admin](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/admin.html) · [Image scan](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/scan.html) (when enabled)

Canopy Relay monitors tomato plants in vertical farms. Open **`index.html`** to select a farm, inspect its layout, and see live readings. Use the direct [Admin link](https://harikrishnan-web.github.io/The-Canopy-Relay/admin.html) to register farms, resize layouts, edit plants, and control the public scanner. Public navigation omits Admin. The URL remains public and management requires administrator sign-in. When an administrator enables public scanning, **`scan.html`** appears in navigation.

The site runs on GitHub Pages with HTML, CSS, and browser JavaScript modules. Firebase Authentication identifies users, Cloud Firestore stores readings and enforces permissions, and the browser analyzes camera frames and photos locally. GitHub Actions prepares the deployment artifact. Running the site requires neither a Node server nor a package install.

## Using the farm

**Farm → vertical → bed → plant.** Plant numbers restart at 1 in every bed. B2V1P3 means Bed 2, Vertical 1, Plant 3. For new farms, enter beds per vertical and plants per bed; the editor multiplies these values to store total positions in each vertical. Existing layouts with uneven bed sizes remain readable and keep their readings; when editing such a layout, enter a whole number of plants per bed to make the beds equal. Internal Firestore keys remain sequential within a vertical to preserve existing documents. Changing the layout can change the displayed bed and plant numbers.

**Batch scan by filename** has no application file-count or file-size cutoff. Add 150 or more photos in one or several selections. On capable devices the next photo is prepared while the current one is classified. At most two photos are in flight. The live report counts all processed files, including skips. The remaining time estimate uses observed throughput after the first scan, excluding invalid filenames and model startup. The browser, available memory and Firebase quotas still apply. Small patches of green foliage trigger automatic cropping with space for soil. The classifier can still reject images with insufficient detail.

**Batch scan by filename** in Admin or Image scan accepts multiple photos such as B2V1P3.jpg and B2V1P3_2.jpg. Choose the farm and select **Scan photos**. Review the report, then enter your administrator email and password on public scans and select **Save reviewed readings**. Discarding the report writes nothing. Accepted views use median health and moisture and the maximum visible leaf and fruit counts. Conflicting stages skip stage and yield. Invalid images are skipped. No images are stored.

**Report dates** filter the latest observation per plant inclusively, in addition to any active report reset. Restore full report clears both filters. Overwritten readings are not archived.

1. In **Admin**, sign in with your Firebase administrator email and password. Enter the farm name and number of verticals. Use **Set each vertical** to give each one its own bed count and total plant count, or **Same for all verticals** for a uniform layout. Switching from uniform to individual fills in a starting value. You can change the layout later.
2. Tap any position, such as **B1V2P50**, and enter just the health percentage or any combination of readings. The position supplies the vertical and plant numbers. The editor fills bed and vertical numbers automatically. Leaf count, observation date, stage, health, moisture, tomato count and disease status are editable. The date starts at the existing observation date or today. Change it when recording a new visit. Blank fields preserve stored values. Enter zero explicitly when appropriate.
3. Choose **Save reading**. Both views subscribe to the same Firestore collection. The current plant details and totals refresh when a change arrives. An open edit form retains its draft and checks for conflicting saves.
4. Choose **Download report** on the dashboard or admin page. The UTF-8 CSV includes the selected farm's entire current layout, including unrecorded positions and positions on other pages. Columns include date, bed, vertical, plant number, leaf count, growth status, health, moisture, tomato count, disease status, farm, plant ID and last update source. Dates use YYYY-MM-DD, falling back to the local calendar date of the last server update for older records. Unavailable values are empty. The report quotes text, escapes quotes and prefixes potential spreadsheet formulas. It represents the latest data for each position.

### Vertical summaries and report periods

Each vertical starts with a single illustrated plant and the rounded mean of its recorded health readings. The summary includes readings on every plant page. A zero counts, and empty positions are excluded. A dash means health has not yet been recorded. Select the summary to open the plants or close it again. Bed and vertical numbers come from the selected position.

Choose **Reset report** and enter your administrator email and password to start a new period for this farm. **Restore full report** requires the same administrator credentials and removes the start time and date filters. **Clear filters** removes ordinary date filters without a password when there is no active reset.

Firebase Authentication verifies the administrator credentials and exact UID in an isolated session, even when public scanning is disabled. The dashboard and Admin share the start time in this browser's local storage. Only positions saved after that time appear, with one latest reading per position. The password protects these controls. Clearing browser storage also removes the local period. Farm records, metrics and other devices remain unchanged.

### Same readings for a vertical

Under **Farm layout & readings**, expand a vertical and tap a plant for an individual edit, or choose **Same for all plants in V2** to apply shared readings to that vertical. The shared form starts empty. For example, entering 65 in moisture and confirming changes moisture on every position in V2, including other pages. Each plant keeps its own growth stage, leaf count and other omitted values. This is a one-time update. Individual plants can be edited again at any time. Camera scans and visitor submissions always target one plant.

The confirmation lists the farm, vertical, count and values. Firestore transactions check the current layout and each reading timestamp, then merge the changes in groups of up to 100. A conflict stops the current group. Previously completed groups remain saved and the editor reports how many positions were updated.

## Configure Firebase and administrator access (browser only)

This package restores the original Canopy Relay application and uses the **current Firebase web configuration from The-Canopy-Relay-2.0**. Project ID: `the-canopy-relay`. Administrator UID: `t9Q3NNVyEudy8OlvFlvoxe1r59n2`. These values are already inserted into `assets/config.js` and the new UID into `firestore.rules`. No source-file edits or CLI are needed.

1. Open [the-canopy-relay Firebase project](https://console.firebase.google.com/project/the-canopy-relay/overview). Confirm the default Firestore database exists and **Authentication → Sign-in method → Email/Password** is enabled.
2. In Authentication → Users, confirm the existing account with the specified UID. Enter that account's real email and password on `admin.html`. No extra administrator, scan-submission, or deletion account is needed. The password is never included in Git or browser configuration.
3. **Before deployment**, paste the entire included `firestore.rules` into Firestore Database → Rules and click Publish. These rules replace the database policy, so use the dedicated project. The original farm and plant validation remains; administrator writes require the exact new UID and password-authenticated token. Old admin UIDs and role documents no longer grant privileges.
4. Add the actual production hostname in Authentication → Settings → Authorized domains (for example `harikrishnan-web.github.io`, no path).
5. After deploying, open `admin.html`, sign in with your actual administrator email/password, register a farm if none is available, and enable the public scanner to expose the Image scan link. If the old data exists in the original Firebase project rather than the new project, changing the config does not migrate it.

## Protect the public deployment

- The Firebase web API key is public app identification. It has been copied from 2.0 and is already in `assets/config.js`. The exact-UID Firestore policy, not the browser key, protects administrative actions.
- Restrict your Firebase browser key to your actual Pages hostname and the required Firebase APIs. Do not allow unrelated billable APIs. Pages repositories on one account share a hostname, so this restriction does not isolate individual repositories. [Firebase web key guidance](https://firebase.google.com/docs/projects/api-keys) · [Google Cloud key restrictions](https://cloud.google.com/docs/authentication/api-keys).
- App Check remains optional. If you already have a valid public reCAPTCHA Enterprise site key for the new project, register it in Firebase and set the GitHub Actions repository variable `APP_CHECK_SITE_KEY`. The existing workflow inserts this public key during packaging. Verify App Check before enabling enforcement; a blank key skips App Check.
- No password, service-account key, or private sensor API key is required to deploy this version.

## Deploy to GitHub Pages (no CLI)

1. Extract the ZIP and upload the contents to the repository root, preserving `assets/`, `scripts/`, `tests/` and `.github/workflows/static.yml`. The three HTML files belong at the root.
2. If using the restored original repository, its old workflow is replaced by the included `static.yml`. If using **The-Canopy-Relay-2.0**, remove the obsolete `.github/workflows/deploy.yml` from that repository so it cannot deploy the replacement dashboard. Keep just the included `static.yml`. The previous `docs/` and `functions/` directories are not needed by the restored application and can be removed if desired.
3. Select GitHub repository Settings → Pages → Source → **GitHub Actions**.
4. Commit the complete project. The included workflow automatically runs the original Node tests, packages all three pages and browser assets, stages the verified Firebase SDK files, and builds the original TinyCLIP model and ONNX Runtime assets. It then deploys the packaged website. No repository secret, local npm install, or terminal is necessary.
5. Open the deployment URL shown under Actions. The direct admin page is `/admin.html` and the public scan page is `/scan.html` (when enabled). Example links for deployment to 2.0: [Dashboard](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/) · [Admin](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/admin.html) · [Image scan](https://harikrishnan-web.github.io/The-Canopy-Relay-2.0/scan.html).

Do not replace the workflow with a simple static-upload workflow: the original image scanner requires the build pipeline to generate its model assets. The restored application has no separate backend or Cloud Functions to deploy.

## Data model and permissions

| Firestore path | Fields and meaning | Client access under the supplied rules |
| --- | --- | --- |
| `settings/scanner` | `enabled` boolean, global across farms | Public read, administrator write |
| `farms/{farmId}` | `name` up to 70 characters, `location` up to 100, `schema: 2`, `isPublic: true`, positive integer `verticals` and `perVertical`, optional `bedsPerVertical` (defaults to 1) and `counts` and `bedCounts` maps keyed by vertical number for plant and bed totals | Public farms are readable. Administrators create and update layouts. |
| `farms/{farmId}/plants/V{v}-P{p}` | One current observation per position | Readable with the parent farm. Only the designated administrator UID can write readings, including scan submissions. |

A position stores integer coordinates `v` and `p`, the last source (`manual` or `scan`) and a server timestamp `updatedAt`. Optional fields are `date` (YYYY-MM-DD), `bed` (positive integer), `leaves` (nonnegative integer), `stage` (sapling, growing or fruiting), integer health and moisture percentages from 0 to 100, `count` from 0 to 9,999 tomatoes and `disease` (1–80 characters). A new document needs at least one detail besides the date. Rules validate coordinate bounds against the selected vertical, field names, types, value ranges, document ID, source and timestamp.

A configured farm stores one document, with a separate reading document created on the first save for each position. For example, `verticals: 3`, `perVertical: 2`, and `counts: {"2":50,"3":1}` give 2, 50 and 1 positions respectively. Missing keys use the shared count. The editor accepts plants per bed (not plants per vertical), calculates the stored vertical totals, and validates positive whole numbers and safe integer totals. For example, 2 verticals × 12 beds × 38 plants per bed creates 912 plant positions. The limits are the browser's numeric precision, available memory and Firestore document capacity. The app shows up to 12 editable counts, 48 vertical summaries and 100 plant cards per vertical at a time, with page controls. Totals include all active positions. Shrinking a layout hides outlying positions and excludes their readings from totals and reports. Expanding restores earlier data. Legacy public farms without layout dimensions appear read-only in one vertical. The reader prefers plant subcollection documents and falls back to an embedded array. Legacy kilogram values are not converted to fruit counts.

## Synchronization and calculations

The Firebase SDK listens to public farms, the scanner setting, and the selected farm's plant subcollection. Switching farms releases the previous plant listener. Firestore transactions compare the reading's last timestamp to the version opened in the dialog. A concurrent edit requires reopening that plant before saving. A save merges the supplied fields into the current reading. The application does not maintain a historical time series.

| Dashboard value | Calculation over active positions |
| --- | --- |
| Overall Farm Score | Rounded mean of recorded health percentages |
| Farm status | Healthy at 80–100, Needs attention at 55–79, Critical below 55, Awaiting readings if health is missing everywhere |
| Average moisture | Rounded mean of recorded moisture percentages |
| Tomato yield | Sum of recorded visible fruit counts |
| Plant positions | Sum of plant counts across all configured verticals |

Each aggregate uses the available observations for that field. Zero counts as an observation. A dash means no values have been recorded. For example, health values of 90 and 70 plus an unrecorded position give a score of 80 across two observed plants.

## Live camera, photo analysis and privacy

The first scan requests roughly 20 MB of cacheable assets from the same Pages site. Camera frames stay in the browser. A worker runs [TinyCLIP](https://github.com/microsoft/Cream/tree/main/TinyCLIP) using [ONNX Runtime Web](https://onnxruntime.ai/docs/tutorials/web/), with one WebAssembly thread. The [quantized model](https://huggingface.co/onnx-community/TinyCLIP-ViT-8M-16-Text-3M-YFCC15M-ONNX) and runtime are MIT licensed. Their notices are packaged with the scanner.

The build script `scripts/stage-scanner.py` verifies dependency hashes, extracts the image encoder and computes the text vectors for `scripts/prompts.json` ahead of time. To prepare a development checkout, use the build workflow's Python dependency versions and run `python scripts/stage-scanner.py assets`. Only contributors building the asset bundle need Python. The dashboard and manual editor work independently of the scanner assets.

A 224 × 224 normalized image embedding is compared with descriptions of tomato growth stages, other crops and objects such as keyboards. The best tomato match needs similarity of at least 0.39, a margin of 0.0025 above the best alternative and 0.003 above the next stage. These are rejection heuristics, not probabilities. A failed check, ambiguous view or unavailable model never falls back to guessing the crop by color. Tiny seedlings can resemble other crops. Try again when true leaves are visible. Live scans recheck the stage before review.

The dashboard shows **Image scan** only after Firestore confirms that the administrator enabled public scanning. Direct visits also check the setting. A cached or pending setting keeps the public scanner hidden. Admins can scan inside the plant editor independently.

1. Open the Pages site over HTTPS. Choose **Start live camera** and allow video access. The camera requests the rear lens without audio. Frame one tomato plant with its leaves, fruit and soil in even light. The browser samples the preview about every 800 ms. **Use readings** stops the stream and opens the review form. **Stop camera**, navigating away, hiding the page or closing the editor releases the stream.
2. **Choose photo** accepts JPEG, PNG, WebP and device-decodable HEIF/HEIC files up to 25 MiB. **Take photo** offers the device picker when live video is unavailable or denied. No app, package, GPU runtime or separate model installation is needed. An internet connection is required for Firebase.
3. Check the readings and adjust estimates. The date defaults to today for a new scan. On the public scanner select a farm, vertical, bed and destination, then enter the submission password and choose **Submit reading**. The destination must be a configured position. The success link opens that plant. Discarding saves nothing. An admin reviews and saves directly from the plant editor.
4. Frames are scaled to at most 640 pixels for one plant or 1280 pixels for a row on the longest side using an in-memory canvas. Pixel buffers are cleared and the canvas is released after analysis. Photo input values are cleared, the image source is removed and temporary object URLs are revoked. The site stores no camera frames or photo files. Only confirmed readings and metadata are sent to Firebase. The phone controls any original file in its camera roll.

### Interpreting the estimates

- Visual health is the percentage of green tissue among green and suspect discolored regions. The algorithm looks for yellow and brown pixels bordered on several sides by green tissue and checks for separate clusters of small brown spots. It may miss large discolored leaves, hidden symptoms, nutrient deficiencies and diseases without obvious color changes. Symptoms are a screening aid. They cannot establish a diagnosis.
- A small RGB decision tree and color thresholds find candidate red and orange regions. Shape and nearby foliage filters produce a visible fruit count. Green or overlapping fruit can be missed. The independent stage check can recognize fruiting plants with green fruit. The tomato count stays blank when no red fruit is countable on a fruiting plant. Review all results before saving.
- One visible green leaflet counts as one leaf. The counter fills interior defects, separates shadow boundaries, finds thick points using a distance transform, checks thin stems and merges nearby peaks. Review the dots on the temporary binary foliage diagram. Tap a missed leaflet to add a dot or tap a dot to remove it. The numeric field can also be edited. The diagram stays in memory during review and is discarded when review ends. Overlapping or hidden leaflets and other green objects can affect the count.
- The moisture estimate compares the median brightness of multiple textured soil regions against the same frame's foliage. The scanner skips inconsistent patches, extreme shadows, glare and flat surfaces. It needs visible soil in the lower center. Without calibration the percentage is a relative appearance estimate rounded to five points. It cannot measure root-zone water content. Live scanning uses the median of three similar frames to reduce jitter. Check estimates before saving.

### Wide view and batch entry

Choose **Wide view · row of plants** for a photo or a live camera capture. Frame a single horizontal row with gaps between canopies. Choose **Scan this row** on live video. The browser counts separate bands of green foliage across the frame, splits at the gaps and runs the tomato classifier and measurements separately on each crop, from left to right. An uncertain crop stops the scan. Touching plants may merge and separate branches may split. Enter the count before capture to override detection with equal-width sections, or take closer photos. This method cannot reliably count stacked rows or obscured plants.

Use **Review plant** to check and edit each result. Select **One plant** for the current result, **Selected plants in this bed** for numbers or ranges such as `1, 3, 5-8`, or **Entire bed**. For multiple results, left-to-right mapping requires the same number of destinations in ascending order. Alternatively choose **Copy current plant’s reading to every target**. With one image result, applying it to multiple plants copies the same fields to each. Check the confirmation before saving. In Admin, start from a plant in the desired bed. Public submissions require the submission password and the enabled scanner setting.

Only populated reading fields are merged. The database transaction verifies bed membership and checks timestamps for concurrent updates. Larger groups are committed in chunks of 100, so a failure in a later chunk leaves earlier chunks saved. Check the saved count before retrying. Firestore rules validate each written plant against the farm layout. Deploy the updated rules when upgrading an existing installation.

### Calibrating moisture

1. With the same phone, growing medium and lighting, scan the plant with soil visible at the bottom. During review open **Calibrate moisture with a sensor**. Enter a measured moisture percentage and save it as the drier or wetter reference.
2. Repeat at a different moisture level using a new scan. Use readings at least ten percentage points apart. The wetter reference must have a sufficiently darker soil appearance. The measured value is copied into the editable review form. Saving a reference does not submit a reading.
3. The scanner interpolates between the reference measurements. It leaves moisture blank outside that range. **Clear calibration** when changing camera or growing medium. Calibration is shared by the scanner and admin editor in the current browser across farms. Local storage holds only numeric reference pairs. No image, sensor identifier or calibration data is uploaded. The confirmed plant reading goes to Firestore only on submission.

The decision tree in `assets/tree.js` was trained on 32 annotated images from Akshay K. Burusa's [Tomato Greenhouse Dataset](https://github.com/akshaykburusa/tomato_greenhouse_dataset) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The model uses color features derived from the annotations. Training photos are excluded from the site.

## Source map and interface

| File | Responsibility |
| --- | --- |
| `index.html`, `admin.html`, `scan.html` | Dashboard and authenticated management interface, including plant dialogs |
| `assets/dashboard.js`, `assets/admin.js` | Dashboard summaries and farm selection; account state, admin forms and scanner settings |
| `assets/ui.js` | Shared workspace, listeners, plant inspection, paging, form validation and saves |
| `assets/cloud.js`, `assets/config.js` | Firebase SDK 11.10.0 initialization, current Firebase config and admin UID, optional App Check, subscriptions and transactions |
| `assets/model.js` | Stage definitions, validation, legacy normalization, virtual layout and metrics |
| `assets/art.js`, `assets/icons.svg` | Crop renderer registry, animated tomato illustrations, rack illustration and interface icons |
| `assets/camera.js`, `assets/photo.js`, `assets/vision.js`, `assets/tree.js`, `assets/classifier.js`, `assets/identify.js`, `assets/tomato-worker.js` | Camera lifecycle, decoding, frame analysis and fruit color classifier |
| `assets/leaves.js`, `assets/moisture.js`, `assets/calibration.js` | Leaf separation, soil appearance and optional browser-local calibration |
| `assets/scan.js`, `assets/scan-review.js`, `assets/report.js` | Protected public review and submission, full-farm CSV export |
| `scripts/stage-sdk.mjs`, `scripts/version-assets.mjs`, `tests/*.test.mjs` | Build-time SDK packaging and dependency-free tests |
| `assets/styles.css` | Adaptive grids, typography, status colors, touch controls, dialogs and reduced-motion styling |
| `firebase.json`, `firestore.rules` | Firestore deployment configuration and server-enforced access policy |
| `.github/workflows/static.yml`, `.gitignore` | Pages packaging and deployment, generated scanner asset exclusion |

Plant cards reflow with their available width. Summary cards use four columns on wider screens and two on smaller screens. Admin forms stack on phones, dialogs scroll within the viewport, and plant animation follows the user's reduced-motion preference. Tomato artwork changes with stage and low health. The illustrated tomatoes symbolize fruiting; the numeric reading gives the actual reported count. To introduce another crop, add its renderer to `art.js` and extend the schema, rules, forms, and image analysis together.

## Verify a deployment

Contributors can run `node --test` with Node 22.7 or newer from the project root. The tests cover camera review and cancellation, mixed layouts, partial updates, farm totals and CSV contents. Browser users need no development tools.

| Check | Expected result |
| --- | --- |
| Open all three pages on a phone and desktop | Navigation, fields, plant cards and dialog buttons fit the available width |
| Register counts 2, 50 and 1, then record health alone at B1V2P50 | The report has 53 positions. A second browser receives the new reading. |
| Record zero fruit and leave another position unrecorded | Zero displays as a value. Missing data displays as a dash. |
| Toggle the public scanner, then sign out | The dashboard follows the toggle. Farm management still requires an admin. |
| Open the same plant in two sessions and save different edits | The stale editor receives a conflict message. |
| Verify App Check before enforcement | Production reads and admin writes register valid tokens. |

**Troubleshooting.** For key or referrer errors, check the project, API allowlist and actual hostname. For permission errors, confirm the included rules were published and the account UID matches the configured administrator. If only photo processing fails, check Actions model build logs, HTTPS, camera permissions, supported image formats and memory. Manual entry remains available to administrators. The public scanner is disabled until enabled in Admin.

## Administrator credentials and deletion

Public visitors can see public farms and analyze images locally when scanning is enabled. Saving scans, registering farms, updating readings/layouts, and toggling the scanner require the one configured administrator. Report resets request the same administrator credentials in a memory-only session. No credentials are embedded in HTML or JavaScript.

To delete a farm, sign in as administrator, choose the farm, expand **Delete selected farm**, enter your current administrator password and confirm its name in the prompt. Reauthentication creates a time-limited approval under the same authorized UID. The approval is consumed atomically when marking the farm for removal. Public reads and plant updates stop, then the app removes plant documents in batches and deletes the farm. Interrupted cleanup can be retried in the admin panel. Only use deletion for farms whose readings you intend to remove.
