// Netlify Function to save Web Push subscriptions
// Place this file in netlify/functions/save-subscription.js

// Import the shared database module
const db = require('./db');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const { subscription, userId, timestamp } = JSON.parse(event.body);

    // Validate input
    if (!subscription || !subscription.endpoint) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          error: 'Missing required field: subscription with endpoint' 
        })
      };
    }

    // Save subscription using the shared database
    const result = db.saveWebPushSubscription({
      subscription,
      userId,
      timestamp,
      createdAt: new Date().toISOString()
    });

    console.log('Saved Web Push subscription:', {
      endpoint: subscription.endpoint.substring(0, 50) + '...',
      userId,
      timestamp
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'Web Push subscription saved successfully',
        count: db.getWebPushSubscriptions().length
      })
    };
  } catch (error) {
    console.error('Error saving Web Push subscription:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: error.message 
      })
    };
  }
};

// Helper function to get all subscriptions (for other functions)
exports.getSubscriptions = () => {
  return db.getWebPushSubscriptions();
};