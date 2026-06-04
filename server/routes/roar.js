const express = require('express');
const router = express.Router();
const { getRawCredentials } = require('./credentials');

function getEndpoint(creds) {
  if (creds.roar_custom_endpoint) {
    const host = creds.roar_custom_endpoint.replace(/^https?:\/\//, '').replace(/\/$/, '');
    return `https://${host}/rip/roar/request`;
  }
  const defaults = {
    production: 'https://roar.advertiserreports.com/rip/roar/request',
    sandbox: 'https://aws-sandbox.advertiserreports.com:9801/rip/roar/request',
  };
  return defaults[creds.roar_environment || 'production'];
}

async function callRoar(payload, creds) {
  const endpoint = getEndpoint(creds);
  const host = new URL(endpoint).hostname;
  const { default: fetch } = await import('node-fetch');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'RoarAuthClientId': String(creds.roar_client_id),
      'RoarAuthUser': creds.roar_username,
      'RoarAuthPassword': creds.roar_password,
    },
    body: JSON.stringify(payload),
  });

  const contentType = response.headers.get('content-type') || '';
  const text = await response.text();

  // Detect HTML response (login page / error page) instead of JSON
  if (!contentType.includes('json') || text.trim().startsWith('<')) {
    const titleMatch = text.match(/<title[^>]*>([^<]+)<\/title>/i);
    const pageTitle = titleMatch ? titleMatch[1].trim() : null;
    const snippet = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
    throw new Error(
      `API returned a web page instead of JSON.\n` +
      (pageTitle ? `Page title: "${pageTitle}"\n` : '') +
      (snippet ? `Page content: ${snippet}\n` : '') +
      `\nEndpoint tried: ${endpoint}\n` +
      `HTTP status: ${response.status}\n\n` +
      `Possible causes:\n` +
      `1. Credentials are incorrect (wrong password or username)\n` +
      `2. The API endpoint may be wrong for your Matchcraft instance\n` +
      `3. Your account may not have API access enabled\n\n` +
      `Ask your Matchcraft admin for the correct API endpoint URL and enter it in Settings → Custom API Endpoint.`
    );
  }

  return JSON.parse(text);
}

// Build the correct API request format (operations[] with account operand)
function buildRequest(accountPayload) {
  return {
    operations: [{
      operator: 'getConnectAccount',
      operands: {
        account: accountPayload,
      },
    }],
  };
}

router.post('/', async (req, res) => {
  const { credentialId } = req.body;
  const creds = getRawCredentials(credentialId);
  if (!creds.roar_client_id || !creds.roar_username || !creds.roar_password) {
    return res.status(400).json({ error: 'Matchcraft credentials not configured. Go to Settings.' });
  }

  // Accept either legacy requestDocument format or new operations format from frontend
  let payload;
  if (req.body.operations) {
    payload = req.body;
  } else if (req.body.requestDocument) {
    // Convert legacy format to new format
    const legacyReq = req.body.requestDocument?.requests?.[0];
    if (legacyReq) {
      payload = buildRequest(legacyReq.requestData || {});
    } else {
      payload = buildRequest({ operator: 'READ' });
    }
  } else {
    payload = buildRequest(req.body.accountPayload || { operator: 'READ' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const data = await callRoar(payload, creds);
    clearTimeout(timeout);
    res.json(data);
  } catch (e) {
    clearTimeout(timeout);
    if (e.name === 'AbortError') {
      res.status(504).json({ error: 'Request timed out after 45s. Try again or use a more specific order ID.' });
    } else {
      res.status(500).json({ error: e.message });
    }
  }
});

// Test connection endpoint
router.post('/test', async (req, res) => {
  const { credentialId } = req.body || {};
  const creds = getRawCredentials(credentialId);
  if (!creds.roar_client_id || !creds.roar_username || !creds.roar_password) {
    return res.status(400).json({ error: 'Credentials not configured. Fill in all fields and save first.' });
  }

  const payload = buildRequest({ operator: 'READ' });

  try {
    const data = await callRoar(payload, creds);
    // New format: data.operations[0].result contains account data
    const result = data?.operations?.[0]?.result;
    if (result) {
      res.json({ success: true, accountName: result.name || `Account #${result.id || 'connected'}` });
    } else if (data?.operations) {
      res.json({ success: true, accountName: 'Connected (no account name returned)' });
    } else {
      // Still return success even if format is unexpected - credentials are valid
      res.json({ success: true, accountName: 'Connected!' });
    }
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
