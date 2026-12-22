# AWS static demo for Forge

Use Amplify Hosting to publish only the offline exercise-library preview. This
is a public static demo, with no API, identity provider, account creation,
camera, food logging, adaptive training, health data, or cross-device sync. Do
not present it as the full beta or use it to collect tester data. The real-user
pilot still follows [the release gates](./public-release.md).

## Deploy

1. Check the AWS Billing console for the current Free Plan credit balance,
   expiry date, and eligible services. Set a small AWS Budget alert for actual
   spend and review Amplify build minutes, storage, and data transfer after the
   first deployment. Credits are finite and Free Plan expiry can suspend the
   environment. Do not rely on it as the public release host.
2. In Amplify Hosting, create an app from the Forge GitHub repository. Choose
   the reviewed branch that contains `amplify.yml`, select **My app is a
   monorepo**, and enter `apps/web` as the app root. Confirm
   `AMPLIFY_MONOREPO_APP_ROOT=apps/web`. The build file installs pinned pnpm
   and publishes `apps/web/dist-ios-preview` from the repository root.
3. Grant the GitHub integration access only to the Forge repository. Enable
   builds for the selected branch only; leave automatic pull-request previews
   disabled. The demo needs no AWS backend, environment variables, secrets,
   service role, or database. Use the generated HTTPS domain at first.
4. Check that the deployed site opens the exercise library and search, loads
   its images and safety cues, and remains usable with the browser offline
   after initial load only if cached by the browser. Confirm no API calls,
   account entry, or third-party requests in the browser network panel.
   Check the response CSP and other headers. Record URL, commit SHA, date,
   browser, and results. Do not call the hosted page an offline app: hosting
   still needs a connection for the first visit.
5. Remove the Amplify app when the demo is over or before the Free Plan
   expires. Recheck billing for residual usage. Do not point the production
   domain to this preview.

The Amplify configuration is unverified on a live AWS account until the first
deployment succeeds. The `customHttp.yml` file applies security headers at
hosting; the HTML also includes a restrictive CSP for local preview builds.
If the application changes to require user data or a backend, use the full
beta deployment and privacy/consent acceptance process instead of expanding
this public preview.
