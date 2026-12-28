# React + TypeScript + Vite

## Set up the Zovac contact form

The website sends enquiries to Google Apps Script. The script saves each accepted enquiry in Google Sheets, then emails the name, email address, company, selected services, message, and submission time to `zovac.ai@gmail.com`. Name and email are required. Company, service interests, and message are optional. Each service page links to the homepage contact form with that service preselected; visitors can choose several services before sending.

### Contact sheet and filtering

Run **setupContactSheet** once in the Apps Script editor after saving the updated Code.gs. Authorize Sheets access. The function uses a sheet bound to the project if available, otherwise creates a workbook called ZOVAC Website Enquiries. Its URL appears in the execution log. It stores the workbook ID in the CONTACT_SHEET_ID script property and uses a dedicated Website enquiries tab. To use an existing workbook in a standalone project, set that property to the workbook ID first.

Rows include time, name, email, company, selected services, message, submitted page path, referrer hostname, submission ID and email status. This records form submissions, not anonymous visitor identities. Page paths omit query strings and referrers include hostnames only.

Submissions from swayamswarupbiswal@gmail.com, infonyxfire@gmail.com and pknssb@gmail.com are rejected. Whole words test, testing or trial in the name, company or message also reject a submission. This rule can reject a genuine enquiry containing those words, so review the filter if that becomes a concern. Rejected entries produce no sheet row or notification.

A sheet failure returns an error to the website. An email failure leaves the enquiry saved with failed in the Email status column. Repeated requests with the same submission ID reuse the existing row. Cell values starting with spreadsheet formula characters are escaped.

After updating the script, publish a new version under the existing deployment URL. Website changes alone cannot update the remote Apps Script deployment.

### 1. Add the Apps Script code and test the email

1. Sign in to [Google Apps Script](https://script.google.com/) with the Google account that will send the notifications. Use `zovac.ai@gmail.com` if you want that account to send them.
2. If you own the Apps Script project already used by the website contact form, open it. Otherwise, click **New project** and name it `Zovac Contact Form`. The contact form and Zovac Studio used separate projects.
3. Open [Code.gs](apps-script/Code.gs) in this repository and copy its contents into the project's `Code.gs` file. In an existing project, replace the old contact handler and keep any unrelated project functions. Keep one `doPost` function. Change `CONTACT_INBOX` at the top if notifications should go to a different address. Click **Save**.
4. In the function dropdown at the top, choose **sendTestContactEmail** and click **Run**. When Google asks, click **Review permissions**, select the sending account, and allow the email permission. Check the inbox for **Zovac website enquiry from Test Visitor**. This editor test works before deployment and uses `visitor@example.com` as its sample reply address.

### 2. Make the script available to the website

If you have an existing contact web app, use **Deploy → Manage deployments**, select it, click the pencil icon, choose **New version**, and click **Deploy**. This publishes the new code under the same URL.

For a new project, use **Deploy → New deployment → Web app**. Set **Execute as** to **Me** and **Who has access** to **Anyone**, then click **Deploy**. This allows visitors to submit without signing in to Google. If your Google Workspace account does not offer **Anyone**, use an account that allows public web apps.

Copy the **Web app URL** ending in `/exec`. The editor-only `/dev` URL requires access to the script project. The public website needs the `/exec` deployment to send enquiries. [Google's web app setup](https://developers.google.com/apps-script/guides/web) · [Updating an existing deployment](https://developers.google.com/apps-script/concepts/deployments)

### 3. Connect the website and send a test enquiry

1. The public Apps Script `/exec` endpoint is set in `.env.production` so Netlify builds can include it. For a different local endpoint, create `.env.local` beside `package.json` and set the following value. Local configuration overrides the production value during local builds.

   ```dotenv
   VITE_CONTACT_SCRIPT_URL="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
   ```

2. Run `npm run dev` and open [http://localhost:3000](http://localhost:3000). Restart Vite if it was already running when you added the setting.
3. Open a service page, choose its contact CTA, and confirm that its service is preselected in the homepage form. Select a second service, then fill in the form using another email address you control. After the site shows **Message Sent!**, open the notification in the receiving inbox and verify both services and the other submitted details. Click **Reply to enquiry** and check that your test email address appears in **To**. The button opens your configured mail app. You can also click Gmail's built-in **Reply** and it will use the same address.
4. When you are ready to update the live site, deploy a fresh build from this folder. If you upload the site files yourself, run `npm run build` and upload the new `dist` folder. If you change the Apps Script deployment URL, update `.env.production` and rebuild. A Netlify environment variable named `VITE_CONTACT_SCRIPT_URL`, if set, may override the file value; keep it aligned with the active `/exec` deployment.

If the form shows that it couldn't confirm the send, check **Executions** in Apps Script. If the `doPost` call appears, open it for details and check the receiving inbox before retrying. If there's no execution, check the `/exec` URL and the deployment's access setting. For authorization errors, run the editor test again using the account that owns the deployment.

## About this project

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

## Meeting requests and content update

The separate approval-based meeting backend is in [apps-script/meetings](apps-script/meetings/README.md). It connects **directly to Apps Script**, with no Netlify Functions or server secret. Deploy it from the ZOVAC Google account, use the committed public `defaultMeetingScriptUrl` in `src/lib/meeting-calendar.ts` (or override it with `VITE_MEETING_SCRIPT_URL`), rebuild and publish `dist` on your static host. The website requires a readable saved-request acknowledgement and never treats an opaque/blocked response as success. Google service quotas and static-host usage limits still apply.

New booking starts directly in the homepage **process section**: “Book a conversation” opens the inline calendar, available times and form. Private approval/reschedule links open `/meeting/` with the same component and brand. Availability has a short anonymous-only cache; mutations validate live conflicts. Unsent email remains queued across daily mail-quota exhaustion, and `meetingHealth` provides an editor-only operational summary. The existing contact form stays separate.

Homepage order: hero → new service (product demo videos) → services → case studies → budget → process (with inline booking) → founder → FAQ → contact. The hero leads with “Automate daily work. Solve internal challenges.” There is no hero booking prompt or extra food-compliance proof section. Websites are a secondary offer. Media production remains visible in the services, navigation links and sitemap, marked coming soon; it is excluded from the contact form and its dedicated page has no contact or booking CTA.

The order-tracking case study uses the supplied outcomes: more than 80% fewer complaints and 25% more repeat customers, explicitly described as business-reported. Exact measurement periods, before/after audit hours for an equivalent product list and an approved client quotation still need to come from the clients; none were invented.

A practical guide at `/guides/what-should-a-small-team-automate-first/` answers a buyer question, links to relevant services and explains measurement and exceptions. Homepage FAQ markup is generated from the same visible questions. Service pages use descriptive headings. The homepage is prerendered so its content and links are available without JavaScript. Sitemap includes the guide and active services.

The content follows [Google's AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide): clear, useful information and ordinary search fundamentals. Structured data describes visible content; it does not promise rankings or AI recommendations. Off-site review generation, client quotations and Google Business Profile changes have not been configured.

Validation: `npm run build`, `node scripts/test-meetings.mjs`, `node scripts/test-meeting-api.mjs`, `node scripts/test-site-revision.mjs`, and ESLint on the changed application files. Repository-wide lint currently has pre-existing errors in the unused UI component library.

## Product demo videos

`/product-demo-videos/` is a static page. `public/players.js` plays the leading YouTube video (`data-lead`) with sound when the browser allows it, otherwise silently with a "Turn on sound" button. Other videos load only when clicked (`data-video`). `/media-production/` redirects here. The contact form sends "Product demo videos" and falls back to the older service name until `apps-script/Code.gs` is deployed again.
