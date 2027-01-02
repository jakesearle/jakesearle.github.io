# Tichu scorecard

The page is at `/tichu/`. GitHub Pages serves the code, Firebase sign-in says who someone is, and
Firestore holds the players and games. **`firestore.rules` is what protects the data**: only people
listed in the `members` collection can read or write anything.

## Connecting Firebase (once)

Already done for the live project, [`jake-tichu`](https://console.firebase.google.com/project/jake-tichu/overview).
These steps are for starting over.

1. In the [Firebase console](https://console.firebase.google.com/), create a project. Skip Google
   Analytics. The free Spark plan is enough.
2. **Authentication → Sign-in method:** enable **Google** and **Email/Password** (leave
   **Email link** off).
3. **Authentication → Settings → Authorized domains:** add `jake.searle.garden`.
   `localhost` is needed only to sign in to the real project from the dev server.
4. **Firestore Database:** create a database in **production mode**, in a region near you.
5. **Firestore → Rules:** replace everything with the contents of `firestore.rules`, then publish.
6. **Project settings → General → Your apps:** add a web app, without Firebase Hosting. Copy
   `apiKey`, `authDomain`, `projectId` and `appId` into `utils/tichu-firebase-config.ts`.

Those four values are public by design and fine to commit. A service account key is not: never
download one into this repo.

## Scorekeepers

The **owner** approves people from the app:

1. They open `/tichu/`, sign in, and send you the code it shows.
2. In **Settings → Scorekeepers**, enter their name and code. Their page opens by itself.

**Remove** in the same list takes away their access. Other scorekeepers can't see or change it.

Only the Firebase console can make someone an owner. In **Firestore → Data → members**, open the
document named with their code (or add it) and set a field `owner` to the **boolean** `true`. Do
this for yourself first. The app can't remove an owner, so you can't lock yourself out.

Sign-in is with Google, or an email and password. Anyone can create an account, but it opens nothing
until the owner approves it. Each account has its own code, so someone who switches to a different
email needs approving again.

## What's stored

- `players`: a nickname and an optional one-character icon, nothing else. The rules reject extra fields.
- `games`: the two teams, the target score, the date, and each round.
- `members`: each scorekeeper's code and the name the owner gave them.
- Firebase Authentication keeps the name and email of anyone who signs in, visible only in the
  console. It handles passwords too, so they never reach the database. People who just play never
  sign in.

Each phone also keeps a copy of the scores so a dropped connection doesn't interrupt a game.
Signing out wipes it. Opening the page from scratch still needs a connection.

If two people edit the same game's rounds at the same moment, the last save wins, so have one
scorekeeper per game.

## Working on it

Scoring and stats are in `utils/tichu.ts`, login and data in `utils/tichu-store.ts`, and the screens
in `components/tichu/`.

`npm run test:rules` checks `firestore.rules` in an emulator. It needs Java 21 or newer, and it
isn't part of CI, so run it after changing the rules. Pushing to GitHub doesn't publish them; this does:

```sh
npx firebase-tools@15 deploy --only firestore --project jake-tichu
```

To try the app without touching real data, run these in two terminals. Sign-in uses a fake account,
and the data is gone when the emulators stop.

```sh
npx firebase-tools@15 emulators:start --only auth,firestore --project demo-tichu
VITE_TICHU_EMULATOR=1 npm run dev
```

Approve the fake account with the code from the page:

```sh
curl -X PATCH -H "Authorization: Bearer owner" -H "Content-Type: application/json" -d '{"fields":{}}' \
  "http://127.0.0.1:8080/v1/projects/demo-tichu/databases/(default)/documents/members/THE_ID"
```
