// Netlify Function to send push notifications
// Place this file in netlify/functions/send-notification.js

// Import the database module to access tokens
const db = require('./db');

// Helper functions to access the "database"
const getTokens = () => db.getFcmTokens();
const getSubscriptions = () => db.getWebPushSubscriptions();

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  try {
    const requestData = JSON.parse(event.body);
    const { title, body, tokens, data, url, type } = requestData;

    // Validate input
    if (!title || !body) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          error: 'Missing required fields: title and body' 
        })
      };
    }

    // Determine notification type based on endpoint or type parameter
    const endpoint = event.path || '';
    let notificationType = type;
    
    if (!notificationType) {
      if (endpoint.includes('webpush')) {
        notificationType = 'webpush';
      } else if (endpoint.includes('fcm')) {
        notificationType = 'fcm';
      } else {
        // Default to FCM if not specified
        notificationType = 'fcm';
      }
    }

    // Handle different notification types
    if (notificationType === 'webpush') {
      return await handleWebPushNotification({ title, body, data, url });
    } else {
      return await handleFCMNotification({ title, body, tokens, data, url });
    }
  } catch (error) {
    console.error('Error sending message:', error);
    
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false,
        error: error.message 
      })
    };
  }
};

async function handleWebPushNotification({ title, body, data, url }) {
  // If no subscriptions provided, get all from "database"
  let targetSubscriptions = getSubscriptions();
  
  if (targetSubscriptions.length === 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({ 
        error: 'No web push subscriptions available to send notifications to' 
      })
    };
  }

  // For this demo, we'll just log the notification instead of actually sending it
  console.log('Sending Web Push notification:', {
    title,
    body,
    subscriptionCount: targetSubscriptions.length,
    data
  });

  // Simulate response
  const response = {
    successCount: targetSubscriptions.length,
    failureCount: 0
  };

  console.log('Successfully sent Web Push notifications:', response);
  
  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      message: 'Web Push notifications sent successfully',
      successCount: response.successCount,
      failureCount: response.failureCount
    })
  };
}

async function handleFCMNotification({ title, body, tokens, data, url }) {
  // If no tokens provided, get all tokens from "database"
  let targetTokens = tokens;
  if (!targetTokens || targetTokens.length === 0) {
    // For demo purposes, we'll use the shared database
    targetTokens = getTokens().map(t => t.token);
    
    if (targetTokens.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          error: 'No FCM tokens available to send notifications to' 
        })
      };
    }
  }

  // For this demo, we'll just log the notification instead of actually sending it
  console.log('Sending FCM notification:', {
    title,
    body,
    tokenCount: Array.isArray(targetTokens) ? targetTokens.length : 1,
    data
  });

  // Simulate response
  const tokenCount = Array.isArray(targetTokens) ? targetTokens.length : (targetTokens ? 1 : 0);
  const response = {
    successCount: tokenCount,
    failureCount: 0
  };

  console.log('Successfully sent FCM notifications:', response);
  
  return {
    statusCode: 200,
    body: JSON.stringify({
      success: true,
      message: 'FCM notifications sent successfully',
      successCount: response.successCount,
      failureCount: response.failureCount
    })
  };
}