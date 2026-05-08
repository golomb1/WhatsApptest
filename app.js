// Import Express.js
const express = require('express');

// Create an Express app
const app = express();

// Middleware to parse JSON bodies
app.use(express.json());

// Set port and verify_token
const port = process.env.PORT || 3000;
const verifyToken = process.env.VERIFY_TOKEN;
const graphApiVersion = process.env.GRAPH_API_VERSION || 'v21.0';
const whatsappBusinessId = process.env.WHATSAPP_BUSINESS_ID;
const whatsappAccessToken = process.env.WHATSAPP_ACCESS_TOKEN || process.env.ACCESS_TOKEN;

async function subscribeWhatsAppApp() {
  if (!whatsappBusinessId || !whatsappAccessToken) {
    console.log(
      'Skipping WhatsApp webhook app subscription: set WHATSAPP_BUSINESS_ID and WHATSAPP_ACCESS_TOKEN to enable it.',
    );
    return null;
  }

  const subscriptionUrl = `https://graph.facebook.com/${graphApiVersion}/${whatsappBusinessId}/subscribed_apps`;
  const response = await fetch(subscriptionUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${whatsappAccessToken}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(`Failed to subscribe WhatsApp app: ${JSON.stringify(data)}`);
  }

  console.log('WhatsApp webhook app subscription enabled:', JSON.stringify(data));
  return data;
}

// Route for GET requests
app.get('/', (req, res) => {
  const { 'hub.mode': mode, 'hub.challenge': challenge, 'hub.verify_token': token } = req.query;

  if (mode === 'subscribe' && token === verifyToken) {
    console.log('WEBHOOK VERIFIED');
    res.status(200).send(challenge);
  } else {
    res.status(403).end();
  }
});

// Route for POST requests
app.post('/', (req, res) => {
  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`\n\nWebhook received ${timestamp}\n`);
  console.log(JSON.stringify(req.body, null, 2));
  res.status(200).end();
});

app.post('/subscribe', async (req, res) => {
  try {
    const data = await subscribeWhatsAppApp();

    if (!data) {
      return res.status(400).json({
        error: 'Missing WHATSAPP_BUSINESS_ID or WHATSAPP_ACCESS_TOKEN environment variable.',
      });
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ error: error.message });
  }
});

// Start the server
app.listen(port, () => {
  console.log(`\nListening on port ${port}\n`);

  subscribeWhatsAppApp().catch((error) => {
    console.error(error.message);
  });
});
