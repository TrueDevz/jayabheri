// Netlify Function to save FCM tokens
// Place this file in netlify/functions/save-fcm-token.js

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
    const { token, userId, timestamp } = JSON.parse(event.body);

    // Validate input
    if (!token) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          error: 'Missing required field: token' 
        })
      };
    }

    // Save token using the shared database
    const result = db.saveFcmToken({
      token,
      userId,
      timestamp,
      createdAt: new Date().toISOString()
    });

    console.log('Saved FCM token:', {
      token: token.substring(0, 20) + '...',
      userId,
      timestamp
    });

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        message: 'FCM token saved successfully',
        count: db.getFcmTokens().length
      })
    };
  } catch (error) {
    console.error('Error saving FCM token:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: error.message 
      })
    };
  }
};

// Helper function to get all tokens (for other functions)
exports.getTokens = () => {
  return db.getFcmTokens();
};