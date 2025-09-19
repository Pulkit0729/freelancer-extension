// URL Monitor Module
// Handles URL change detection and navigation monitoring

class URLMonitor {
  constructor(onUrlChange) {
    this.currentUrl = window.location.href;
    this.urlCheckInterval = null;
    this.onUrlChange = onUrlChange; // Callback function to call when URL changes
    
    this.startUrlMonitoring();
  }

  startUrlMonitoring() {    
    // Comprehensive URL monitoring using all available methods
    
    // Method 1: Interval checking (most reliable fallback)
    this.urlCheckInterval = setInterval(() => {
      this.checkUrlChange();
    }, 500); // Reduced to 500ms for faster detection
    
    // Method 2: Override history methods (primary SPA detection)
    this.overrideHistoryMethods();
    
    // Method 3: Listen for browser navigation events
    window.addEventListener('popstate', () => {
      setTimeout(() => this.handleUrlChange(), 50);
    });
    
    window.addEventListener('hashchange', () => {
      setTimeout(() => this.handleUrlChange(), 50);
    });
    
    // Method 4: Watch for click events on navigation elements
    document.addEventListener('click', (e) => {
      const target = e.target.closest('a, button, [role="button"]');
      if (target) {
        // Check if it's likely a navigation element
        const href = target.href || target.getAttribute('href');
        const onclick = target.getAttribute('onclick');
        const classes = target.className;
        
        if ((href && href.includes('freelancer.in')) || 
            (onclick && onclick.includes('navigate')) ||
            (classes && (classes.includes('nav') || classes.includes('link')))) {
          
          // Multiple checks at different intervals
          setTimeout(() => this.checkUrlChange(), 100);
          setTimeout(() => this.checkUrlChange(), 500);
          setTimeout(() => this.checkUrlChange(), 1000);
          setTimeout(() => this.checkUrlChange(), 2000);
        }
      }
    }, true); // Use capture phase
    
    // Method 5: MutationObserver for title changes (common in SPAs)
    try {
      const titleElement = document.querySelector('title');
      if (titleElement && titleElement.parentNode) {
        const titleObserver = new MutationObserver(() => {
          setTimeout(() => this.checkUrlChange(), 100);
        });
        
        titleObserver.observe(titleElement, {
          childList: true,
          characterData: true,
          subtree: true
        });
      }
    } catch (error) {
    }
    
    // Method 6: Watch for specific freelancer.in navigation patterns
    try {
      if (document.body) {
        const navigationObserver = new MutationObserver((mutations) => {
          mutations.forEach((mutation) => {
            if (mutation.type === 'childList') {
              mutation.addedNodes.forEach((node) => {
                if (node.nodeType === Node.ELEMENT_NODE) {
                  // Look for navigation-related elements
                  if (node.matches && (
                      node.matches('[class*="page"]') ||
                      node.matches('[class*="content"]') ||
                      node.matches('[class*="main"]') ||
                      node.matches('main, section, article')
                    )) {
                    setTimeout(() => this.checkUrlChange(), 200);
                  }
                }
              });
            }
          });
        });
        
        navigationObserver.observe(document.body, {
          childList: true,
          subtree: true
        });
      }
    } catch (error) {
    }
    
    // Method 7: Listen for custom events that SPAs might dispatch
    window.addEventListener('routechange', () => {
      this.handleUrlChange();
    });
    
    window.addEventListener('navigationend', () => {
      this.handleUrlChange();
    });
  }

  overrideHistoryMethods() {
    // Store original methods
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;
    
    // Override pushState
    history.pushState = (...args) => {
      const result = originalPushState.apply(history, args);
      
      // Multiple detection attempts with different delays
      setTimeout(() => this.handleUrlChange(), 10);
      setTimeout(() => this.handleUrlChange(), 100);
      setTimeout(() => this.handleUrlChange(), 300);
      
      return result;
    };
    
    // Override replaceState
    history.replaceState = (...args) => {
      const result = originalReplaceState.apply(history, args);
      
      // Multiple detection attempts with different delays
      setTimeout(() => this.handleUrlChange(), 10);
      setTimeout(() => this.handleUrlChange(), 100);
      setTimeout(() => this.handleUrlChange(), 300);
      
      return result;
    };
    
    // Also hook into the Navigation API if available (newer browsers)
    if ('navigation' in window) {
      window.navigation.addEventListener('navigate', (event) => {
        setTimeout(() => this.handleUrlChange(), 50);
      });
    }
  }

  checkUrlChange() {
    if (this.currentUrl !== window.location.href) {
      this.handleUrlChange();
    }
  }

  handleUrlChange() {
    const newUrl = window.location.href;
    if (this.currentUrl !== newUrl) {
      const oldUrl = this.currentUrl;
      this.currentUrl = newUrl;
      
      // Call the callback function with old and new URLs
      if (this.onUrlChange && typeof this.onUrlChange === 'function') {
        this.onUrlChange(oldUrl, newUrl);
      }
    }
  }

  // Cleanup method
  cleanup() {
    if (this.urlCheckInterval) {
      clearInterval(this.urlCheckInterval);
      this.urlCheckInterval = null;
    }
  }

  // Getter for current URL
  getCurrentUrl() {
    return this.currentUrl;
  }
}

// Export for use in content script
window.URLMonitor = URLMonitor;
