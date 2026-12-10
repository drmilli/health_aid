# Sending email through Google Apps Script

For hosts that block mail ports (Render's free plan blocks 25, 465 and 587). The API sends each
email over HTTPS to a small script on your Gmail account, and the script sends it from that Gmail.
Free, no domain needed. A normal Gmail account can send about 100 emails a day this way.

## Set up the script (about 10 minutes)

1. Sign in to the Gmail account that should send the codes, and open https://script.google.com.
2. **New project**. Name it "Health Aid email relay".
3. Delete the sample code and paste all of [apps-script-relay.gs](apps-script-relay.gs). Save.
4. Make a secret on your computer: `openssl rand -base64 48`.
5. **Project Settings** (gear icon) → **Script properties** → **Add script property**:
   name `SECRET`, value the secret from step 4. Save.
6. Back in the editor, pick `authorize` in the function menu and click **Run**. Approve the
   permission to send email as you. (Google may warn that the app isn't verified: it's your own
   script; choose Advanced → Go to project.)
7. **Deploy** → **New deployment** → type **Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
   Deploy, and copy the **Web app URL**. It ends in `/exec`.

"Anyone" lets the API reach the script without a Google sign-in. The script refuses any request
without the secret.

## Set it on the API (Render → Environment)

```
EMAIL_PROVIDER=appsscript
APPS_SCRIPT_URL=https://script.google.com/macros/s/…/exec
APPS_SCRIPT_SECRET=<the same secret as in the script properties>
```

`AUTH_OTP_SECRET` must also be set. Remove `GMAIL_APP_PASSWORD` if it's there; it isn't used.

## Good to know

- Keep the URL and secret only in Render and the script properties. Anyone with both could send
  email from your Gmail. If either leaks, change the secret in both places.
- After editing the script, use **Deploy → Manage deployments → Edit → New version** so the same
  URL runs the new code.
- Move to a domain and a provider such as Resend when you can: emails from your own domain are
  more trusted and the daily limit is far higher.

# Test mode (until email works)

`SIGN_IN_TEST_EMAILS=you@example.com,tester@example.com` (up to 10). For these addresses only, the
API returns the sign-in code to the screen, marked "Test mode", instead of emailing it. Everyone
else still needs working email.

Anyone who knows a test address can sign in as it, so use test addresses only for accounts with
made-up data. Staff accounts still need their passkey after the code. Remove the setting to turn
test mode off.
