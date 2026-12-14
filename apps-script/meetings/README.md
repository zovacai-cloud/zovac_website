# ZOVAC Meetings — separate Apps Script project

This folder is independent of `../Code.gs` and the existing enquiry form. Do not paste it into the contact project. The shared calendar and form live in `src/components/MeetingBooking.tsx`. The homepage process section opens them inline; `src/sections/MeetingPage.tsx` provides the private review/reschedule view.

## Architecture: no Netlify Functions

New requests begin inside the homepage **process section**, through its “Book a conversation” button. Owner review, suggested times and visitor rescheduling use private **/meeting/** links. Both views use the same branded calendar and form. Visiting `/meeting/` without a booking link returns to the homepage calendar.

**Website → Apps Script → private Sheets / Google Calendar / Mail.**

There is no Netlify Function, server connector, booking platform subscription, shared frontend API secret, iframe or Google-hosted form. The website sends a plain-text JSON POST directly to the Apps Script `/exec` deployment, omits Google cookies and follows redirects. It requires a readable JSON acknowledgement before reporting success. Blocked, opaque or timed-out responses show an error; they never count as a confirmed submission. Mutations are not retried automatically.

This removes **Netlify meeting compute usage**, not Google's service quotas or the static website host's own bandwidth/deployment limits. The static `dist` website can move to another static host without changing the booking backend, after updating canonical URLs and `MEETING.website` to the new website URL.

## One-time setup with the ZOVAC account

1. Sign in to https://script.google.com/ as **zovac.ai@gmail.com**. Create a standalone project named **ZOVAC Meetings**. Copy this folder's **Code.gs** into it. No HTML file is needed. Keep the existing contact script separate.
2. In the editor, click **+ beside Services → Google Calendar API → v3 → Identifier: Calendar → Add**. This fixes `Calendar is not defined`. If Calendar is already listed with a different identifier, change it to `Calendar`. Then in Project Settings enable **Show appsscript.json manifest file in editor** and use this folder's manifest to align the timezone, service and permissions. If using a standard Google Cloud project, enable Google Calendar API in that Cloud project too. Default Apps Script Cloud projects enable it automatically when the service is added.
3. Review `MEETING` at the top of Code.gs:
   - `website`: your actual website's `/meeting/` URL, used in private email links.
   - `calendar` and `busyCalendars`: the owner's calendar and any calendars that should block time.
   - Prepared defaults: Monday–Friday, 10:00–17:00 Asia/Kolkata, 20-minute calls, 10-minute buffer, 24-hour notice, 30-day window and 24-hour pending holds.
   - `maxNewRequestsPerDay`: prepared public-intake cap of 20 new requests in a rolling 24 hours. This bounds initial notification load; existing private approval/reschedule links still work. Adjust it to your actual Google account allowance and demand. Each new approved conversation normally sends three emails in total: owner review, visitor confirmation and owner confirmation.
4. Run **setupMeetings** once and authorize Calendar, Sheets, mail and triggers. Setup checks Calendar access first, then creates a private request workbook and a five-minute email retry trigger. Rerunning it reuses the existing workbook and trigger. Save the workbook URL from the execution log. Setup sends no emails.
5. **Deploy → New deployment → Web app**. Execute as **Me**, access **Anyone**. Copy the **`/exec` URL**. Visitors must not need Google sign-in; `/dev` is not the public deployment.
6. The current public deployment URL is committed as `defaultMeetingScriptUrl` in `src/lib/meeting-calendar.ts`, so ordinary Git/static builds work without host variables. If replacing the deployment, update that constant. For an optional local/build override, set this in `.env.production`:

   ```dotenv
   VITE_MEETING_SCRIPT_URL="https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
   ```

   This deployment URL is public configuration, not a password. Never put Google credentials or private booking tokens in environment files. If `.env.local` contains the same setting it overrides the production file during local builds; align it. Alternatively set the same variable through your static host's build settings. Keep `VITE_CONTACT_SCRIPT_URL` unchanged.
7. Run **`npm run build`**, then publish **`dist`** to your static host. No Functions, server variables or function deployment are needed. Local testing uses **`npm run dev`**, not Netlify Dev.
8. For script updates, publish a **new version under the same Apps Script deployment**. Website builds cannot update the remote script. If migrating from the earlier connector version, the old `MEETING_SCRIPT_URL` / `MEETING_API_SECRET` Netlify variables and Apps Script `MEETING_API_SECRET` property are unused and can be removed. Neither old secret is sent to the browser.

## Direct-connection security and browser behaviour

The public API intentionally serves anonymous availability and accepts new meeting requests. Anyone can inspect the public deployment URL; hiding it is not authentication. New requests use server-side input validation, a honeypot, a per-email cap and the configurable global intake cap. These controls bound routine intake; they are not a guarantee against determined abuse or exhaustion of Google execution quotas.

Reading a private booking or acting as the owner requires the appropriate unguessable **per-booking token**. Changing an `admin` flag without the owner token grants no owner access. Request bodies carry credentials; email URLs keep tokens in the fragment. GET never approves, changes or exposes a private booking. There is no JSONP endpoint for private details and no shared secret embedded in the frontend.

The native page stays on your website, but Google supplies the backend response. Test the deployed `/exec` endpoint from the actual site in Safari/iPhone, Chrome/Android, desktop Chrome and private browsing. Google deployment/authentication changes, outages or a browser/network blocking the cross-origin response can still prevent direct access. The website shows email scheduling if that happens. A successful mocked test does not establish real Google/browser compatibility.

## Request and reschedule behaviour

- Anonymous availability is cached for up to 30 seconds to reduce repeated Calendar/Sheets reads. Saving a booking invalidates that cache. Private views are not cached. Requests and approvals always recheck live owner calendar events and pending requests before accepting a slot. A manual Calendar edit can briefly make a displayed slot stale; the live recheck rejects it. All-day and recurring events block time, transparent/declined events do not. Calendar read failures stop booking rather than treating the calendar as empty.
- Submitting a request holds the proposed slot for 24 hours and queues **one email to ZOVAC only**. The on-page receipt explains that this is not a confirmed meeting. The owner email opens the same `/meeting/` website page with owner controls. ZOVAC reviews the request and explicitly presses Approve, Suggest selected time or Decline request. Opening an email link never changes a booking.
- Approval rechecks availability, creates a Calendar event and Google Meet, then sends separate confirmation emails to the visitor and ZOVAC. The visitor is not added as a Calendar attendee: the two confirmation emails provide the meeting time, Meet link and reschedule link without extra automatic Calendar invitations.
- Visitor reschedule links reopen the website’s same form with the original name, email, company and example filled and locked. The visitor chooses a free replacement; ZOVAC must approve it. The existing confirmed event stays in place until approval updates it. The Meet link stays the same.
- If ZOVAC suggests a time, the visitor receives a link to the same prefilled page, with that slot selected. They can request it or choose another. That response returns to ZOVAC for approval.
- Holds expire after 24 hours. Expired requests cannot be approved without selecting a fresh time. Declining a replacement leaves the previous confirmed meeting intact.
- A script lock serializes this project's requests, suggestions and approvals. Calendar conflicts are rechecked when approving. Other apps and manual Calendar edits do not share this lock: a simultaneous external calendar edit can still race a check. Keep the calendar accurate and review the confirmation.
- Opaque, unguessable links grant access to one booking. Owner links can approve and change its time; visitor links can request changes. Treat them as private and do not forward them. No visitor identity is embedded in URLs. Email link scanners cannot trigger an approval because state changes require a deliberate form action.
- Retries reuse the initial request ID and Calendar event ID. Email work is persisted with the request and retried by the trigger. A rare process crash immediately after an email is delivered but before its sent flag saves may cause a duplicate email; email delivery cannot be transactional with Sheets.

## Verify before enabling publicly

Use an email address you control for the visitor and check the workbook, inboxes and calendar:

1. Place a busy event on the owner calendar; verify that it and the buffer disappear from the form. Check all-day events and any secondary calendars.
2. Submit a request, verify only the ZOVAC inbox receives a review email and that the requested slot is no longer offered to another visitor.
3. Open the owner email link without acting: nothing should change. Approve in the page; confirm both emails include the time, timezone and working Meet link.
4. Open the visitor reschedule link. Verify details are filled, choose a replacement, and verify the original Calendar event stays unchanged until approval. Approve the replacement and confirm there is still exactly one event.
5. Suggest another time as owner, choose that suggestion as visitor, and verify it comes back for approval. Repeat with another available time.
6. Put a conflicting event on Calendar after requesting but before approving: approval must stop. Decline a reschedule and verify the previous meeting remains.
7. Try a stale owner page, a wrong token, duplicate submission and a temporarily unavailable Calendar. None should create duplicate or conflicting bookings.
8. Check Apps Script **Executions** and the JSON mail entries for delivery errors. Correct authorization/quota problems and run **retryMeetingMail**. Google quotas still apply.

Run `node scripts/test-meetings.mjs`, `node scripts/test-meeting-api.mjs` and `node scripts/test-site-revision.mjs`. Local tests simulate Google services and the browser transport. They cover availability, holds, approval, conflicts, suggestions, stale links, native website URLs, rescheduling, retry safety, token enforcement, malformed requests, direct acknowledgements, caching and quota-aware email queues. Real Google authorization, cross-origin responses, delivery and Meet generation require the deployed-account checks above.

## Operating this over time

- **After setup:** run the real-browser and approval tests before promoting the site. Keep the request workbook private. Save the script source and manifest in this repository.
- **Weekly:** run `meetingHealth` in the editor. It reports request count, active requests, queued emails and remaining email-recipient allowance without printing names or private links. Review Apps Script Executions for failures.
- **When email allowance runs out:** requests stay saved; unsent messages stay queued for the five-minute retry trigger. Quotas are owned by Google and can be shared with other scripts on the sending account. Sent-message HTML is removed from the Sheet record after delivery; idempotency/status metadata remains.
- **Monthly:** download a private backup of the request workbook and review whether pending items need a reply. Limit access to people who manage meetings. Agree on a retention period for visitor information rather than keeping it indefinitely.
- **As the Sheet grows:** completed historical requests can move to a private archive after their meeting dates, holds and email work are finished. Do not remove future confirmed meetings or pending requests; that would break their management links. The current implementation scans request rows, so assess runtime as volume grows. Archival is an operating step, not an implemented automatic deletion job.
- **If demand exceeds Google's allowance:** first measure actual requests, Calendar calls and queued mail. The shared frontend API contract allows a later migration to a server/database you operate. Self-hosting needs an always-on machine, HTTPS, backups and an email delivery provider/account; it cannot honestly be promised as unlimited and cost-free.

Google currently lists consumer Apps Script limits including **100 email recipients/day** and **6 minutes per execution**; these can change. Public intake defaults leave room for confirmations, but reschedules and other scripts also use the allowance. See [Google's quotas](https://developers.google.com/apps-script/guides/services/quotas), [Content Service redirects](https://developers.google.com/apps-script/guides/content), and [cache behaviour](https://developers.google.com/apps-script/reference/cache/cache).
