# Canopy Relay — complete, preconfigured project

All project files are included. Firebase web configuration and the administrator UID are already set. The website connects directly to your Firestore project: the-canopy-relay.

## Directory

```text
Canopy_Relay_Complete/
├── .gitignore
├── README.md
├── firebase.json
├── firestore.rules
├── docs/
│   ├── index.html
│   └── app.js
└── functions/
    ├── index.js
    ├── package.json
    └── package-lock.json
```

## GitHub Pages (no code changes and no CLI)

1. Upload every file and folder from the ZIP to your GitHub repository, keeping the directory structure intact. Do not upload future private secret files.
2. Repository Settings > Pages: select Deploy from a branch, main, /docs, Enforce HTTPS. The website lives exclusively in docs/. The backend source remains in the repository but is not part of the published site.
3. Firebase Console > Authentication: enable Email/Password, verify your existing administrator account is active, and add your GitHub Pages hostname under Authorized domains (for example harikrishnan-web.github.io if that is your site).
4. Firebase Console > Firestore Database > Rules: copy and publish the entire included firestore.rules file before opening the public website. Publishing rules replaces existing database rules; use this project's dedicated database. The rules already contain the correct administrator UID, so no editing is needed.
5. Open the GitHub Pages site and sign in with the administrator credentials you created in Firebase Authentication.

The frontend needs no build system, CLI, Firebase Hosting, Cloud Functions, external API address, or private credentials to connect to the configured Firestore database.

## Readings

The dashboard reads the default Firestore database's `positions` collection. Use one document per position, with the position number as its document ID (e.g., "1").

- position: integer 1–53
- healthScore: number 0–100
- temperatureC: optional number
- humidityPercent: optional number 0–100
- soilMoisturePercent: optional number 0–100
- receivedAt: optional Firestore timestamp

Missing readings appear as —. The average is calculated only from measured positions. An empty database shows 0 of 53.

Only the authorized Firebase admin account can read monitoring data through the website. Client-side writes are denied, including from the admin dashboard. Any existing trusted writer or Firebase Console project administrator can supply data. If your existing collection/field names differ, the app needs a schema adaptation.

## Included optional backend

The functions folder contains the secure sensor-ingestion backend from the full project, with its dependencies. It is **source code only**, not deployed by GitHub Pages. You do not need to deploy it to use the website. Firebase.json configures optional Firestore rules and functions deployment; Firebase Hosting is intentionally absent.

The optional backend accepts authenticated POST readings using x-api-key and stores them in positions. Its secret CANOPY_INGEST_KEY must be configured securely at deployment and in the trusted sender, never in this repository or the web config. It is not the Firebase browser key. No real private key is included. No new data will be received from this function unless it is separately deployed and a sender is configured. This package does not integrate an unspecified external API.

For the no-CLI frontend-only workflow, ignore the functions folder and firebase.json beyond retaining them in the repository. No cloud functions or new backend services have been deployed for you.

## Security

The Firebase web key is already included and intentionally public. Firebase Auth and restrictive rules protect the database. The account password, ingestion secret, and any service-account files must never be committed.

App Check is not preconfigured because a separate website site key was not supplied. Do not enforce App Check for this frontend unless it is integrated and tested first.

The website can be opened by anyone, but the data is restricted to your configured admin; a Firebase project IAM administrator may still administer the database through the Console. This package has not been deployed to or live-tested against your Firebase project.
