// Simple in-memory database simulation for testing
// In production, you would use a real database like MongoDB, PostgreSQL, etc.

// In-memory storage
const fcmTokens = [];
const webPushSubscriptions = [];

// FCM Tokens functions
exports.saveFcmToken = (tokenData) => {
  // Check if token already exists
  const existingIndex = fcmTokens.findIndex(t => t.token === tokenData.token);
  
  if (existingIndex >= 0) {
    // Update existing token
    fcmTokens[existingIndex] = { ...fcmTokens[existingIndex], ...tokenData };
  } else {
    // Add new token
    fcmTokens.push(tokenData);
  }
  
  return { success: true, message: 'FCM token saved successfully' };
};

exports.getFcmTokens = () => {
  return [...fcmTokens]; // Return a copy
};

exports.getFcmTokenByUserId = (userId) => {
  return fcmTokens.filter(t => t.userId === userId);
};

// Web Push Subscriptions functions
exports.saveWebPushSubscription = (subscriptionData) => {
  // Check if subscription already exists
  const existingIndex = webPushSubscriptions.findIndex(s => s.subscription.endpoint === subscriptionData.subscription.endpoint);
  
  if (existingIndex >= 0) {
    // Update existing subscription
    webPushSubscriptions[existingIndex] = { ...webPushSubscriptions[existingIndex], ...subscriptionData };
  } else {
    // Add new subscription
    webPushSubscriptions.push(subscriptionData);
  }
  
  return { success: true, message: 'Web Push subscription saved successfully' };
};

exports.getWebPushSubscriptions = () => {
  return [...webPushSubscriptions]; // Return a copy
};

exports.getWebPushSubscriptionByUserId = (userId) => {
  return webPushSubscriptions.filter(s => s.userId === userId);
};

// Export the storage for debugging
exports.getStorage = () => {
  return {
    fcmTokens: [...fcmTokens],
    webPushSubscriptions: [...webPushSubscriptions]
  };
};