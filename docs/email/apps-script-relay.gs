/**
 * Health Aid email relay (Google Apps Script).
 *
 * Sends the API's emails (sign-in codes, notifications) from the Gmail account that owns this
 * script, over HTTPS, for hosts that block mail ports. Setup: docs/email/apps-script-relay.md.
 *
 * The shared secret lives in Project Settings → Script properties as SECRET, never in this code.
 * Requests without the right secret are refused, and nothing about a request is logged.
 */
function doPost(e) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    if (!secret || secret.length < 32 || typeof data.secret !== 'string' || !sameText_(data.secret, secret)) {
      return reply_({ ok: false });
    }
    if (typeof data.to !== 'string' || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(data.to) ||
        typeof data.subject !== 'string' || typeof data.text !== 'string') {
      return reply_({ ok: false });
    }

    // The same message sent twice (a retry) goes out once.
    var key = Utilities.base64EncodeWebSafe(
      Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(data.idempotencyKey || Utilities.getUuid()))
    ).slice(0, 43);
    var cache = CacheService.getScriptCache();
    if (cache.get(key)) return reply_({ ok: true, id: key });

    MailApp.sendEmail({
      to: data.to,
      subject: data.subject.slice(0, 200),
      body: data.text.slice(0, 10000),
      htmlBody: typeof data.html === 'string' ? data.html.slice(0, 200000) : undefined,
      name: typeof data.name === 'string' && data.name ? data.name.slice(0, 60) : 'Health Aid',
    });
    cache.put(key, '1', 21600);
    return reply_({ ok: true, id: key });
  } catch (error) {
    return reply_({ ok: false });
  }
}

/** Compares without stopping at the first difference. */
function sameText_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function reply_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor (select it, then Run) to grant permission to send mail. */
function authorize() {
  MailApp.getRemainingDailyQuota();
}
