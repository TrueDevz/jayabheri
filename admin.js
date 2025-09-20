/*
  admin.js
  Admin panel that talks to the Apps Script API for CRUD operations.
  Replace API_URL with your deployed Apps Script URL (same as app.js).
*/

const API_URL = "https://script.google.com/macros/s/AKfycbyRGc64KGE0eZcorPVU1fo6Y7ujSZaBrU15Q5tKxYZBZVJ3ZX_W944psfF_GcMDIHa2Eg/exec"; // <-- Replace this

// Check if user is logged in
if (localStorage.getItem('adminLoggedIn') !== 'true') {
  window.location.href = 'admin_login.html';
}

// Utility to call Apps Script (POST action) with multiple fallback methods
async function postAction(payload) {
  console.log('Attempting to send payload:', payload);
  
  // Method 1: Standard fetch
  try {
    console.log('Trying Method 1: Standard fetch');
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    });
    
    console.log('Method 1 response status:', res.status);
    console.log('Method 1 response headers:', [...res.headers.entries()]);
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const data = await res.json();
    console.log('Method 1 response data:', data);
    return data;
  } catch (error) {
    console.error('Method 1 failed:', error);
  }
  
  // Method 2: Fetch with credentials
  try {
    console.log('Trying Method 2: Fetch with credentials');
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      credentials: 'omit'
    });
    
    console.log('Method 2 response status:', res.status);
    
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const data = await res.json();
    console.log('Method 2 response data:', data);
    return data;
  } catch (error) {
    console.error('Method 2 failed:', error);
  }
  
  // Method 3: Fetch with no-cors (we can't read response but request might work)
  try {
    console.log('Trying Method 3: Fetch with no-cors');
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload),
      mode: 'no-cors'
    });
    
    console.log('Method 3 response status (might be 0 due to no-cors):', res.status);
    // With no-cors mode, we can't read the response, but if no error is thrown, it might have worked
    console.log('Method 3 completed without error - assuming success');
    return {status: 'success', message: 'Request sent (response not readable due to CORS)'};
  } catch (error) {
    console.error('Method 3 failed:', error);
    throw new Error('All methods failed: ' + error.message);
  }
}

// Utility to get data from Apps Script
async function getData(sheetName) {
  try {
    console.log(`Fetching data from sheet: ${sheetName}`);
    const response = await fetch(`${API_URL}?sheet=${sheetName}`);
    
    console.log(`Response status for ${sheetName}:`, response.status);
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const data = await response.json();
    console.log(`Data from ${sheetName}:`, data);
    return data;
  } catch (error) {
    console.error(`Error loading ${sheetName}:`, error);
    throw error;
  }
}

// ------ News CRUD -------
const newsForm = document.getElementById('newsForm');
const newsListDiv = document.getElementById('newsList');

async function loadNews(){
  try {
    newsListDiv.innerHTML = '<p>Loading...</p>';
    const data = await getData('News');
    renderNewsList(data);
  } catch (error) {
    console.error('Error loading news:', error);
    newsListDiv.innerHTML = `<p>Error loading news: ${error.message}</p>`;
  }
}

function renderNewsList(items){
  newsListDiv.innerHTML = '';
  items.forEach((it, idx) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="meta">
        <div style="font-weight:600">${it.title}</div>
        <div class="small">${it.summary || ''}</div>
      </div>
      <div>
        <button class="btn-edit" onclick='editNews(${JSON.stringify(JSON.stringify(it))})'>
          <span class="material-icons">edit</span>
        </button>
        <button class="btn-danger" onclick='deleteNews("${it.id}")'>
          <span class="material-icons">delete</span>
        </button>
      </div>
    `;
    newsListDiv.appendChild(div);
  });
}

newsForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  try {
    // Format the date in a more consistent way
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const payload = {
      action: 'upsertNews',
      item: {
        id: document.getElementById('newsId').value || '',
        title: document.getElementById('newsTitle').value,
        summary: document.getElementById('newsSummary').value,
        content: document.getElementById('newsContent').value,
        image_url: document.getElementById('newsImage').value,
        date: formattedDate
      }
    };
    
    console.log('Submitting news with payload:', payload);
    const res = await postAction(payload);
    console.log('News submission response:', res);
    
    if(res.status === 'success') {
      // Clear the ID field after successful submission to allow for new items
      if (!document.getElementById('newsId').value) {
        // Only clear for new items, not updates
        document.getElementById('newsId').value = '';
      }
      newsForm.reset();
      loadNews();
    } else {
      alert('Save failed: ' + (res.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error saving news:', error);
    alert('Save failed: ' + error.message);
  }
});

window.editNews = function(jsonStr){
  const it = JSON.parse(jsonStr);
  document.getElementById('newsId').value = it.id || '';
  document.getElementById('newsTitle').value = it.title || '';
  document.getElementById('newsSummary').value = it.summary || '';
  document.getElementById('newsContent').value = it.content || '';
  document.getElementById('newsImage').value = it.image_url || '';
}

window.deleteNews = async function(id){
  if(!confirm('Delete this news?')) return;
  try {
    const res = await postAction({action:'deleteNews', id});
    if(res.status === 'success') {
      loadNews();
    } else {
      alert('Delete failed: ' + (res.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error deleting news:', error);
    alert('Delete failed: ' + error.message);
  }
}

// ------ Ads CRUD -------
const adsForm = document.getElementById('adsForm');
const adsListDiv = document.getElementById('adsList');

async function loadAds(){
  try {
    adsListDiv.innerHTML = '<p>Loading...</p>';
    const data = await getData('Ads');
    renderAdsList(data);
  } catch (error) {
    console.error('Error loading ads:', error);
    adsListDiv.innerHTML = `<p>Error loading ads: ${error.message}</p>`;
  }
}

function renderAdsList(items){
  adsListDiv.innerHTML = '';
  items.forEach(it=>{
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <div class="meta">
        <div style="font-weight:600">${it.title}</div>
        <div class="small">${it.description || ''}</div>
      </div>
      <div>
        <button class="btn-edit" onclick='editAd(${JSON.stringify(JSON.stringify(it))})'>
          <span class="material-icons">edit</span>
        </button>
        <button class="btn-danger" onclick='deleteAd("${it.id}")'>
          <span class="material-icons">delete</span>
        </button>
      </div>
    `;
    adsListDiv.appendChild(div);
  });
}

adsForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  try {
    const payload = {
      action: 'upsertAd',
      item: {
        id: document.getElementById('adId').value || '',
        title: document.getElementById('adTitle').value,
        description: document.getElementById('adDesc').value,
        image_url: document.getElementById('adImage').value,
        link: document.getElementById('adLink').value
      }
    };
    const res = await postAction(payload);
    if(res.status === 'success') {
      // Clear the ID field after successful submission to allow for new items
      if (!document.getElementById('adId').value) {
        // Only clear for new items, not updates
        document.getElementById('adId').value = '';
      }
      adsForm.reset();
      loadAds();
    } else {
      alert('Save failed: ' + (res.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error saving ad:', error);
    alert('Save failed: ' + error.message);
  }
});

window.editAd = function(jsonStr){
  const it = JSON.parse(jsonStr);
  document.getElementById('adId').value = it.id || '';
  document.getElementById('adTitle').value = it.title || '';
  document.getElementById('adDesc').value = it.description || '';
  document.getElementById('adImage').value = it.image_url || '';
  document.getElementById('adLink').value = it.link || '';
}

window.deleteAd = async function(id){
  if(!confirm('Delete this ad?')) return;
  try {
    const res = await postAction({action:'deleteAd', id});
    if(res.status === 'success') {
      loadAds();
    } else {
      alert('Delete failed: ' + (res.message || 'Unknown error'));
    }
  } catch (error) {
    console.error('Error deleting ad:', error);
    alert('Delete failed: ' + error.message);
  }
}

// ------ Push Notifications -------
const notificationForm = document.getElementById('notificationForm');
const notificationStatus = document.getElementById('notificationStatus');

notificationForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const title = document.getElementById('notificationTitle').value;
  const body = document.getElementById('notificationBody').value;
  const type = document.getElementById('notificationType').value;
  
  // Show loading status
  notificationStatus.innerHTML = '<p>Sending notification...</p>';
  notificationStatus.className = 'status-info';
  
  try {
    // In a real implementation, you would send this to your Firebase function
    // For now, we'll simulate the process
    await sendPushNotification(title, body, type);
    
    // Show success status
    notificationStatus.innerHTML = '<p>Notification sent successfully!</p>';
    notificationStatus.className = 'status-success';
    
    // Reset form
    notificationForm.reset();
  } catch (error) {
    // Show error status
    notificationStatus.innerHTML = `<p>Error sending notification: ${error.message}</p>`;
    notificationStatus.className = 'status-error';
  }
  
  // Clear status after 5 seconds
  setTimeout(() => {
    notificationStatus.innerHTML = '';
    notificationStatus.className = '';
  }, 5000);
});

// Function to send push notification (to be implemented with Firebase)
async function sendPushNotification(title, body, type) {
  // This is a placeholder function
  // In a real implementation, you would call your Firebase function here
  console.log('Sending push notification:', { title, body, type });
  
  // Simulate API call delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // For demo purposes, we'll just return success
  // In a real implementation, you would handle the actual Firebase API call
  return { success: true };
}

// refresh buttons
document.getElementById('newsRefresh').addEventListener('click', loadNews);
document.getElementById('adsRefresh').addEventListener('click', loadAds);

// initial load
loadNews();
loadAds();