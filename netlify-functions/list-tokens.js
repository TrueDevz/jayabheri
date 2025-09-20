// Netlify Function to list all FCM tokens
// Place this file in netlify/functions/list-tokens.js

// Import the token storage
const fcmTokenModule = require('./save-fcm-token');
const webPushModule = require('./save-subscription');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    // Get tokens from the modules
    const fcmTokens = fcmTokenModule.getTokens();
    const webPushSubscriptions = webPushModule.getSubscriptions();

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        fcmTokens: fcmTokens.map(t => ({
          token: t.token.substring(0, 20) + '...',
          userId: t.userId,
          timestamp: t.timestamp,
          createdAt: t.createdAt
        })),
        webPushSubscriptions: webPushSubscriptions.map(s => ({
          endpoint: s.subscription.endpoint.substring(0, 50) + '...',
          userId: s.userId,
          timestamp: s.timestamp,
          createdAt: s.createdAt
        })),
        counts: {
          fcmTokens: fcmTokens.length,
          webPushSubscriptions: webPushSubscriptions.length
        }
      })
    };
  } catch (error) {
    console.error('Error listing tokens:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: error.message 
      })
    };
  }
};