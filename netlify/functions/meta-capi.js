const crypto = require('crypto');

function sha256(value) {
  if (!value) return undefined;
  return crypto.createHash('sha256').update(String(value).trim().toLowerCase()).digest('hex');
}

function normalisePhone(phone) {
  if (!phone) return undefined;
  // Strip everything except digits, then hash
  return phone.replace(/\D/g, '');
}

exports.handler = async function (event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  const { META_ACCESS_TOKEN, META_DATASET_ID, TEST_EVENT_CODE } = process.env;

  if (!META_ACCESS_TOKEN || !META_DATASET_ID) {
    console.error('meta-capi: missing META_ACCESS_TOKEN or META_DATASET_ID env vars');
    return { statusCode: 500, body: JSON.stringify({ error: 'Server misconfiguration' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body);
  } catch {
    return { statusCode: 400, body: 'Invalid JSON' };
  }

  const { event_id, page_url, fbc, fbp, name, phone, postcode, service } = body;

  // Client IP — Netlify passes the real IP via x-nf-client-connection-ip, falling back to x-forwarded-for
  const clientIp =
    event.headers['x-nf-client-connection-ip'] ||
    (event.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
    '';
  const userAgent = event.headers['user-agent'] || '';

  const userData = {
    client_ip_address: clientIp,
    client_user_agent: userAgent,
  };

  if (fbc) userData.fbc = fbc;
  if (fbp) userData.fbp = fbp;

  const hashedName = sha256(name);
  const hashedPhone = sha256(normalisePhone(phone));
  if (hashedName) userData.fn = [hashedName];
  if (hashedPhone) userData.ph = [hashedPhone];

  // IMPORTANT: test_event_code must be at the TOP LEVEL of payload, NOT inside data[0].
  // Placing it inside data[0] is a known gotcha — test events will not register in Events Manager.
  const payload = {
    data: [
      {
        event_name: 'Funnel Completed',
        event_time: Math.floor(Date.now() / 1000),
        event_id: event_id,
        event_source_url: page_url || '',
        action_source: 'website',
        user_data: userData,
        custom_data: {
          service: service || '',
          postcode: postcode || '',
        },
      },
    ],
  };

  // Only include test_event_code if the env var is set (remove the var in production)
  if (TEST_EVENT_CODE) {
    payload.test_event_code = TEST_EVENT_CODE;
  }

  const url = `https://graph.facebook.com/v18.0/${META_DATASET_ID}/events?access_token=${META_ACCESS_TOKEN}`;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await res.json();

    if (!res.ok) {
      console.error('meta-capi: CAPI error', JSON.stringify(result));
    }

    return {
      statusCode: res.ok ? 200 : 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result),
    };
  } catch (err) {
    console.error('meta-capi: fetch failed', err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
