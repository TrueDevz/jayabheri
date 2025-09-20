/*
  common.js
  Shared utilities for the Jayabheri News app
  Contains common functions used across multiple pages
*/

// Dark mode functionality
function initializeDarkMode() {
  const toggleButton = document.getElementById('darkModeToggle');
  if (!toggleButton) return;
  
  const currentTheme = localStorage.getItem('theme') || 'light';
  
  if (currentTheme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
    toggleButton.innerHTML = '<span class="material-icons">light_mode</span>';
  }
  
  toggleButton.addEventListener('click', function() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    if (currentTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.setItem('theme', 'light');
      toggleButton.innerHTML = '<span class="material-icons">dark_mode</span>';
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
      toggleButton.innerHTML = '<span class="material-icons">light_mode</span>';
    }
  });
}

// Service Worker registration
function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
      navigator.serviceWorker.register('sw.js')
        .then(function(registration) {
          console.log('ServiceWorker registration successful with scope: ', registration.scope);
          
          // Check for service worker updates
          registration.update();
          
          // Listen for update found
          registration.addEventListener('updatefound', () => {
            const newWorker = registration.installing;
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                console.log('New service worker available, refresh to update');
              }
            });
          });
        })
        .catch(function(err) {
          console.log('ServiceWorker registration failed: ', err);
        });
    });
    
    // Listen for controlling service worker changes
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      console.log('Service worker controller changed');
    });
  }
}

// Drawer Navigation Functions
function openDrawer() {
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawerOverlay');
  
  if (drawer && overlay) {
    drawer.classList.add('open');
    overlay.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeDrawer() {
  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('drawerOverlay');
  
  if (drawer && overlay) {
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// Search Functions
function openSearch() {
  const searchContainer = document.getElementById('searchContainer');
  const searchInput = document.getElementById('searchInput');
  
  if (searchContainer && searchInput) {
    searchContainer.classList.add('active');
    searchInput.focus();
  }
}

function closeSearch() {
  const searchContainer = document.getElementById('searchContainer');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  
  if (searchContainer) {
    searchContainer.classList.remove('active');
  }
  
  if (searchInput) {
    searchInput.value = '';
  }
  
  if (searchResults) {
    searchResults.innerHTML = '';
    searchResults.classList.remove('active');
  }
}

function performSearch(query) {
  const searchResults = document.getElementById('searchResults');
  
  if (!searchResults) return;
  
  if (!query.trim()) {
    searchResults.innerHTML = '';
    searchResults.classList.remove('active');
    return;
  }
  
  // Get news data from localStorage
  const newsList = JSON.parse(localStorage.getItem('newsList') || '[]');
  
  // Filter news based on query (search in title and summary)
  const filteredNews = newsList.filter(item => 
    item.title.toLowerCase().includes(query.toLowerCase()) ||
    (item.summary && item.summary.toLowerCase().includes(query.toLowerCase()))
  );
  
  if (filteredNews.length === 0) {
    searchResults.innerHTML = '<div class="search-result-item"><p>ఫలితాలు కనిపించలేదు</p></div>';
  } else {
    searchResults.innerHTML = filteredNews.map(item => `
      <div class="search-result-item" data-id="${item.id}">
        <div class="search-result-title">${item.title}</div>
        <div class="search-result-summary">${item.summary || ''}</div>
      </div>
    `).join('');
    
    // Add event listeners to search results
    document.querySelectorAll('.search-result-item').forEach(item => {
      item.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        if (id) {
          closeSearch();
          window.location.href = `news-detail.html?id=${encodeURIComponent(id)}`;
        }
      });
    });
  }
  
  searchResults.classList.add('active');
}

// Initialize common functionality
function initializeCommon() {
  // Initialize dark mode
  initializeDarkMode();
  
  // Register service worker
  registerServiceWorker();
  
  // Add event listeners for drawer navigation
  const menuIcon = document.getElementById('menuIcon');
  const closeDrawerBtn = document.getElementById('closeDrawer');
  const drawerOverlay = document.getElementById('drawerOverlay');
  
  if (menuIcon) {
    menuIcon.addEventListener('click', openDrawer);
  }
  
  if (closeDrawerBtn) {
    closeDrawerBtn.addEventListener('click', closeDrawer);
  }
  
  if (drawerOverlay) {
    drawerOverlay.addEventListener('click', closeDrawer);
  }
  
  // Add event listeners for search
  const searchIcon = document.getElementById('searchIcon');
  const searchBackIcon = document.getElementById('searchBackIcon');
  const searchClearIcon = document.getElementById('searchClearIcon');
  const searchInput = document.getElementById('searchInput');
  
  if (searchIcon) {
    searchIcon.addEventListener('click', openSearch);
  }
  
  if (searchBackIcon) {
    searchBackIcon.addEventListener('click', closeSearch);
  }
  
  if (searchClearIcon) {
    searchClearIcon.addEventListener('click', () => {
      const searchInput = document.getElementById('searchInput');
      const searchResults = document.getElementById('searchResults');
      
      if (searchInput) {
        searchInput.value = '';
      }
      
      if (searchResults) {
        searchResults.innerHTML = '';
        searchResults.classList.remove('active');
      }
    });
  }
  
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      performSearch(e.target.value);
    });
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', initializeCommon);
