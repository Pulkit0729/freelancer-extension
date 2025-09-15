// Content script for Freelancer Bid Writer extension
class FreelancerBidInjector {
  constructor() {
    this.isInjected = false;
    this.bidButton = null;
    this.retryCount = 0;
    this.maxRetries = 15;
    this.urlCheckInterval = null;
    this.currentUrl = window.location.href;
    
    // Polling feature variables
    this.isPolling = false;
    this.pollingInterval = null;
    this.pollingButton = null;
    this.isPollingButtonInjected = false;
    this.pollingStateRestored = false;
    
    // Audio context for notifications
    this.audioContext = null;
    this.preloadedAudio = null;
    
    console.log('Freelancer Bid Writer: Initializing on', this.currentUrl);
    
    // Initialize audio on first user interaction

    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });
    
    // Start immediately and aggressively
    this.init();
    this.startUrlMonitoring();
    
    // Restore polling state after initialization
    setTimeout(() => {
      this.restorePollingState();
    }, 100);
  }


  async savePollingState() {
    try {
      const state = {
        freelancer_polling_active: this.isPolling,
        freelancer_polling_url: window.location.href
      };
      console.log('Freelancer Bid Writer: Saving polling state:', state);
      await chrome.storage.local.set(state);
      console.log('Freelancer Bid Writer: Polling state saved successfully');
    } catch (error) {
      console.log('Freelancer Bid Writer: Could not save polling state:', error);
    }
  }

  init() {
    // Multiple initialization attempts
    this.attemptInjection();
    
    // Wait for different loading states
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.attemptInjection();
        this.checkProjectsOnPageLoad();
      });
    }
    
    window.addEventListener('load', () => {
      this.attemptInjection();
      this.checkProjectsOnPageLoad();
    });
    
    // Continuous attempts for dynamic content
    setTimeout(() => this.attemptInjection(), 500);
    setTimeout(() => this.attemptInjection(), 1000);
    setTimeout(() => this.attemptInjection(), 2000);
    setTimeout(() => this.attemptInjection(), 4000);
    setTimeout(() => this.attemptInjection(), 6000);
    setTimeout(() => this.attemptInjection(), 8000);

    // Also check projects after page loads
    setTimeout(() => this.checkProjectsOnPageLoad(), 3000);

    // Watch for dynamic content changes
    this.observePageChanges();
  }

  startUrlMonitoring() {
    console.log('Freelancer Bid Writer: Starting URL monitoring on', this.currentUrl);
    
    // Comprehensive URL monitoring using all available methods
    
    // Method 1: Interval checking (most reliable fallback)
    this.urlCheckInterval = setInterval(() => {
      this.checkUrlChange();
    }, 500); // Reduced to 500ms for faster detection
    
    // Method 2: Override history methods (primary SPA detection)
    this.overrideHistoryMethods();
    
    // Method 3: Listen for browser navigation events
    window.addEventListener('popstate', () => {
      console.log('Freelancer Bid Writer: Popstate detected');
      setTimeout(() => this.handleUrlChange(), 50);
    });
    
    window.addEventListener('hashchange', () => {
      console.log('Freelancer Bid Writer: Hashchange detected');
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
          
          console.log('Freelancer Bid Writer: Navigation click detected:', target);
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
      console.log('Freelancer Bid Writer: Could not observe title element:', error);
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
                    console.log('Freelancer Bid Writer: Major content change detected');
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
      console.log('Freelancer Bid Writer: Could not observe body element:', error);
    }
    
    // Method 7: Listen for custom events that SPAs might dispatch
    window.addEventListener('routechange', () => {
      console.log('Freelancer Bid Writer: Custom route change detected');
      this.handleUrlChange();
    });
    
    window.addEventListener('navigationend', () => {
      console.log('Freelancer Bid Writer: Navigation end detected');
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
      console.log('Freelancer Bid Writer: PushState intercepted:', args[2] || window.location.href);
      
      // Multiple detection attempts with different delays
      setTimeout(() => this.handleUrlChange(), 10);
      setTimeout(() => this.handleUrlChange(), 100);
      setTimeout(() => this.handleUrlChange(), 300);
      
      return result;
    };
    
    // Override replaceState
    history.replaceState = (...args) => {
      const result = originalReplaceState.apply(history, args);
      console.log('Freelancer Bid Writer: ReplaceState intercepted:', args[2] || window.location.href);
      
      // Multiple detection attempts with different delays
      setTimeout(() => this.handleUrlChange(), 10);
      setTimeout(() => this.handleUrlChange(), 100);
      setTimeout(() => this.handleUrlChange(), 300);
      
      return result;
    };
    
    // Also hook into the Navigation API if available (newer browsers)
    if ('navigation' in window) {
      window.navigation.addEventListener('navigate', (event) => {
        console.log('Freelancer Bid Writer: Navigation API event:', event.destination.url);
        setTimeout(() => this.handleUrlChange(), 50);
      });
    }
  }

  checkUrlChange() {
    if (this.currentUrl !== window.location.href) {
      console.log('Freelancer Bid Writer: URL change detected via interval check');
      this.handleUrlChange();
    }
  }

  handleUrlChange() {
    const newUrl = window.location.href;
    if (this.currentUrl !== newUrl) {
      console.log('Freelancer Bid Writer: URL changed from', this.currentUrl, 'to', newUrl);
      this.currentUrl = newUrl;
      
      // Reset state
      this.isInjected = false;
      this.retryCount = 0;
      
      // Reset polling state
      this.isPollingButtonInjected = false;
      
      // Remove existing buttons
      const existingButtons = document.querySelectorAll('.freelancer-ai-bid-btn, .freelancer-ai-btn-container, .freelancer-polling-btn, .freelancer-polling-container, .freelancer-polling-header-container');
      existingButtons.forEach(btn => btn.remove());
      
      // Try injection multiple times with different delays
      this.attemptInjection();
      setTimeout(() => this.attemptInjection(), 500);
      setTimeout(() => this.attemptInjection(), 1000);
      setTimeout(() => this.attemptInjection(), 2000);
      setTimeout(() => this.attemptInjection(), 4000);
      setTimeout(() => this.attemptInjection(), 6000);
      
      // Check projects on URL change for notification
      setTimeout(() => this.checkProjectsOnPageLoad(), 3000);
    }
  }

  attemptInjection() {
    // Check for project listing page (for polling feature)
    if (this.isProjectListingPage()) {
      console.log('Freelancer Bid Writer: On projects listing page, injecting polling button');
      this.injectPollingButton();
    }
    
    // Check for individual project page (for bid button)
    if (this.shouldInjectOnCurrentPage()) {
      console.log('Freelancer Bid Writer: On individual project page, injecting bid button');
      this.injectBidButton();
    }
    
    // Log if neither condition is met
    if (!this.isProjectListingPage() && !this.shouldInjectOnCurrentPage()) {
      console.log('Freelancer Bid Writer: Not on a relevant page, current URL:', window.location.href);
    }
  }

  isProjectListingPage() {
    const url = window.location.href;
    // Check if we're on the projects listing page
    return url.includes('freelancer.in') && 
           (url.includes('/search/projects') || 
            (url.includes('/projects') && !url.includes('/projects/')) ||
            url.endsWith('/projects'));
  }

  shouldInjectOnCurrentPage() {
    const url = window.location.href;
    // Check if we're on a project page or contest page
    return url.includes('freelancer.in') && 
           (url.includes('/projects/') || url.includes('/contest/'));
  }

  observePageChanges() {
    const setupObserver = () => {
      try {
        if (!document.body) {
          console.log('Freelancer Bid Writer: document.body not ready, retrying...');
          setTimeout(setupObserver, 100);
          return;
        }

        const observer = new MutationObserver((mutations) => {
          // Check if significant content was added
          let significantChange = false;
          
          for (const mutation of mutations) {
            if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
              for (const node of mutation.addedNodes) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                  // Check if it's a form, textarea, or major content container
                  if (node.tagName === 'FORM' || 
                      node.tagName === 'TEXTAREA' || 
                      node.querySelector('textarea') ||
                      node.querySelector('form') ||
                      (node.classList && node.classList.contains('main-content')) ||
                      (node.classList && node.classList.contains('project-details'))) {
                    significantChange = true;
                    break;
                  }
                }
              }
            }
          }
          
          if (significantChange && !this.isInjected) {
            console.log('Freelancer Bid Writer: Significant content change detected, attempting injection');
            setTimeout(() => this.attemptInjection(), 500);
          }
        });

        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
        
        console.log('Freelancer Bid Writer: Page change observer setup successfully');
        
      } catch (error) {
        console.log('Freelancer Bid Writer: Could not setup page change observer:', error);
        // Retry after a delay
        setTimeout(setupObserver, 1000);
      }
    };

    // Setup observer when DOM is ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupObserver);
    } else {
      setupObserver();
    }
  }

  findBidTextarea() {
    // Look for common selectors for bid textarea on freelancer.in
    const selectors = [
      '#descriptionTextArea',
      'textarea[placeholder*="What makes you the best candidate"]',
      'textarea[id*="descriptionTextArea"]',
      'textarea[placeholder*="bid"]',
      'textarea[placeholder*="proposal"]',
      'textarea[name*="description"]',
      'textarea[data-testid*="bid"]',
      '#bidDescription',
      '.bid-form textarea',
      '[class*="bid"] textarea',
      '[class*="proposal"] textarea'
    ];

    for (const selector of selectors) {
      const textarea = document.querySelector(selector);
      if (textarea) {
        return textarea;
      }
    }

    // Fallback: look for any textarea in a form
    const textareas = document.querySelectorAll('textarea');
    for (const textarea of textareas) {
      const parent = textarea.closest('form, .form, [class*="bid"], [class*="proposal"]');
      if (parent) {
        return textarea;
      }
    }

    return null;
  }

  extractProjectInfo() {
    const info = {
      description: '',
      budget: '',
      skills: [],
      timeframe: ''
    };

    // Extract project description
    const descSelectors = [
      '[class*="project-description"]',
      '[class*="project-details"]',
      '[data-testid*="description"]',
      '.description',
      '#description',
      'h1 ~ p',
      'h2 ~ p'
    ];

    for (const selector of descSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim().length > 50) {
        info.description = element.textContent.trim();
        break;
      }
    }

    // Fallback: get text from main content area
    if (!info.description) {
      const mainContent = document.querySelector('main, .main-content, [role="main"]');
      if (mainContent) {
        const paragraphs = mainContent.querySelectorAll('p, div');
        for (const p of paragraphs) {
          if (p.textContent.trim().length > 100) {
            info.description = p.textContent.trim();
            break;
          }
        }
      }
    }

    // Extract budget information
    const budgetElements = document.querySelectorAll('*');
    for (const element of budgetElements) {
      const text = element.textContent;
      if (text.match(/\$[\d,]+|\$\d+\s*-\s*\$\d+|budget.*\$[\d,]+/i)) {
        info.budget = text.match(/\$[\d,\-\s]+/)[0];
        break;
      }
    }

    // Extract skills
    const skillElements = document.querySelectorAll('[class*="skill"], [class*="tag"], .badge, .chip');
    for (const element of skillElements) {
      const skill = element.textContent.trim();
      if (skill && skill.length < 30) {
        info.skills.push(skill);
      }
    }

    // Extract timeframe
    const timeElements = document.querySelectorAll('*');
    for (const element of timeElements) {
      const text = element.textContent;
      if (text.match(/\d+\s*(day|week|month|hour)s?|deadline|timeline/i)) {
        info.timeframe = text.trim();
        break;
      }
    }

    return info;
  }

  injectBidButton() {
    if (this.isInjected) return;
    
    console.log(`Freelancer Bid Writer: Attempting injection (attempt ${this.retryCount + 1}) on ${window.location.href}`);

    const textarea = this.findBidTextarea();
    if (!textarea) {
      this.retryCount++;
      if (this.retryCount < this.maxRetries) {
        console.log('Bid textarea not found, retrying in 2 seconds...');
        setTimeout(() => this.injectBidButton(), 2000);
      } else {
        console.log('Freelancer Bid Writer: Max retries reached, will retry on next page change');
      }
      return;
    }

    // Check if button already exists
    if (document.querySelector('.freelancer-ai-bid-btn')) {
      console.log('Freelancer Bid Writer: Button already exists');
      this.isInjected = true;
      return;
    }

    console.log('Freelancer Bid Writer: Found textarea, creating button:', textarea);

    // Create the AI bid button
    this.bidButton = document.createElement('button');
    this.bidButton.type = 'button';
    this.bidButton.className = 'freelancer-ai-bid-btn';
    this.bidButton.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L13.09 8.26L22 12L13.09 15.74L12 22L10.91 15.74L2 12L10.91 8.26L12 2Z" fill="currentColor"/>
      </svg>
      <span>Write AI Bid</span>
    `;

    // Add click handler
    this.bidButton.addEventListener('click', (e) => {
      e.preventDefault();
      this.generateAndInsertBid(textarea);
    });

    // Find the best place to insert the button
    const insertLocation = this.findInsertLocation(textarea);
    if (insertLocation) {
      insertLocation.appendChild(this.bidButton);
      this.isInjected = true;
      console.log('Freelancer Bid Writer: AI Bid button injected successfully');
    } else {
      console.log('Freelancer Bid Writer: Could not find insertion location');
    }
  }

  findInsertLocation(textarea) {
    // Try to find a toolbar or button container near the textarea
    const parent = textarea.parentElement;
    
    // Look for existing button containers
    const buttonContainers = [
      parent.querySelector('.btn-group'),
      parent.querySelector('.button-group'),
      parent.querySelector('.toolbar'),
      parent.querySelector('[class*="button"]'),
      parent.querySelector('[class*="action"]')
    ].filter(Boolean);

    if (buttonContainers.length > 0) {
      return buttonContainers[0];
    }

    // Create a container if none exists
    const container = document.createElement('div');
    container.className = 'freelancer-ai-btn-container';
    textarea.parentElement.insertBefore(container, textarea.nextSibling);
    return container;
  }

  async generateAndInsertBid(textarea) {
    if (this.bidButton.disabled) return;

    // Show loading state
    this.bidButton.disabled = true;
    const originalContent = this.bidButton.innerHTML;
    this.bidButton.innerHTML = `
      <div class="loading-spinner"></div>
      <span>Generating...</span>
    `;

    try {
      // Extract project information
      const projectInfo = this.extractProjectInfo();
      
      if (!projectInfo.description) {
        throw new Error('Could not extract project description from the page');
      }

      // Send message to background script to generate bid
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'generateBid',
          projectDescription: projectInfo.description,
          budget: projectInfo.budget,
          skills: projectInfo.skills,
          timeframe: projectInfo.timeframe
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });

      if (response.success) {
        // Insert the generated bid into the textarea
        textarea.value = response.bid;
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
        textarea.dispatchEvent(new Event('change', { bubbles: true }));
        
        // Show success feedback
        this.showFeedback('Bid generated successfully!', 'success');
      } else {
        throw new Error(response.error);
      }

    } catch (error) {
      console.error('Error generating bid:', error);
      this.showFeedback(`Error: ${error.message}`, 'error');
    } finally {
      // Restore button state
      this.bidButton.disabled = false;
      this.bidButton.innerHTML = originalContent;
    }
  }

  showFeedback(message, type) {
    const feedback = document.createElement('div');
    feedback.className = `freelancer-ai-feedback ${type}`;
    feedback.textContent = message;
    
    this.bidButton.parentElement.appendChild(feedback);
    
    setTimeout(() => {
      feedback.remove();
    }, 3000);
  }

  injectPollingButton() {
    if (this.isPollingButtonInjected) return;
    
    console.log('Freelancer Bid Writer: Attempting to inject polling button, current polling state:', this.isPolling);

    // Check if button already exists
    if (document.querySelector('.freelancer-polling-btn')) {
      console.log('Freelancer Bid Writer: Polling button already exists');
      this.isPollingButtonInjected = true;
      return;
    }

    // Find a good location to inject the polling button
    const insertLocation = this.findPollingButtonLocation();
    if (!insertLocation) {
      console.log('Freelancer Bid Writer: Could not find location for polling button, retrying...');
      setTimeout(() => this.injectPollingButton(), 2000);
      return;
    }

    // Create the polling button
    this.pollingButton = document.createElement('button');
    this.pollingButton.type = 'button';
    this.pollingButton.className = 'freelancer-polling-btn';
    
    // Set initial button state based on polling status
    this.updatePollingButtonState();

    // Add click handler
    this.pollingButton.addEventListener('click', (e) => {
      e.preventDefault();
      this.togglePolling();
    });

    // Insert the button
    insertLocation.appendChild(this.pollingButton);
    
    this.isPollingButtonInjected = true;
    console.log('Freelancer Bid Writer: Polling button injected successfully, state:', this.isPolling);
    
    // If polling was already active, start the interval
    if (this.isPolling && !this.pollingInterval) {
      console.log('Freelancer Bid Writer: Starting polling interval after button injection');
      this.startPollingInternal();
    }
  }

  updatePollingButtonState() {
    if (!this.pollingButton) return;
    
    if (this.isPolling) {
      this.pollingButton.classList.add('active');
      this.pollingButton.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M6 6H18V18H6V6Z" fill="currentColor"/>
        </svg>
        <span>Stop Refresh</span>
      `;
    } else {
      this.pollingButton.classList.remove('active');
      this.pollingButton.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 4V1L8 5L12 9V6C15.31 6 18 8.69 18 12C18 13.01 17.75 13.97 17.3 14.8L18.76 16.26C19.54 15.03 20 13.57 20 12C20 7.58 16.42 4 12 4ZM12 18C8.69 18 6 15.31 6 12C6 10.99 6.25 10.03 6.7 9.2L5.24 7.74C4.46 8.97 4 10.43 4 12C4 16.42 7.58 20 12 20V23L16 19L12 15V18Z" fill="currentColor"/>
        </svg>
        <span>Auto Refresh</span>
      `;
    }
  }

  findPollingButtonLocation() {
    // Try to find the search results header area first (preferred location)
    const searchResultsLocations = [
      document.querySelector('.SearchResultsHeader-details'),
      document.querySelector('.SearchResultsHeader-title'),
      document.querySelector('.SearchResultsHeader'),
      document.querySelector('[class*="SearchResultsHeader"]')
    ].filter(Boolean);

    if (searchResultsLocations.length > 0) {
      const headerElement = searchResultsLocations[0];
      
      // Look for existing action containers in the header
      let actionContainer = headerElement.querySelector('.SearchResultsHeader-my-lists-button')?.parentElement ||
                           headerElement.querySelector('[class*="action"]') ||
                           headerElement.querySelector('[class*="button"]');
      
      if (!actionContainer) {
        // Create a container and insert it in the header details section
        const container = document.createElement('div');
        container.className = 'freelancer-polling-header-container';
        container.style.cssText = `
          display: flex;
          align-items: center;
          margin-left: auto;
          gap: 8px;
        `;
        
        // Try to insert into the header details section which uses flex with space-between
        const detailsElement = document.querySelector('.SearchResultsHeader-details');
        if (detailsElement) {
          detailsElement.appendChild(container);
          return container;
        } else {
          // Fallback: append to the header element
          headerElement.appendChild(container);
          return container;
        }
      } else {
        // Insert into existing action container
        return actionContainer;
      }
    }

    // Fallback to other header areas if SearchResultsHeader not found
    const fallbackLocations = [
      // Look for header areas
      document.querySelector('header'),
      document.querySelector('.header'),
      document.querySelector('[class*="header"]'),
      // Look for navigation areas
      document.querySelector('nav'),
      document.querySelector('.nav'),
      document.querySelector('[class*="nav"]'),
      // Look for toolbar areas
      document.querySelector('.toolbar'),
      document.querySelector('[class*="toolbar"]'),
      // Look for filter/sort areas
      document.querySelector('[class*="filter"]'),
      document.querySelector('[class*="sort"]'),
      // Look for main content area
      document.querySelector('main'),
      document.querySelector('.main'),
      document.querySelector('[class*="main"]')
    ].filter(Boolean);

    if (fallbackLocations.length > 0) {
      // Create a fixed position container as fallback
      const container = document.createElement('div');
      container.className = 'freelancer-polling-container';
      container.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 10000;
        background: white;
        border-radius: 8px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        padding: 8px;
      `;
      
      document.body.appendChild(container);
      return container;
    }

    return null;
  }

  togglePolling() {
    if (this.isPolling) {
      this.stopPolling();
    } else {
      this.startPolling();
    }
  }

  startPolling() {
    if (this.isPolling) return;
    
    this.isPolling = true;
    console.log('Freelancer Bid Writer: Starting auto refresh every 10 seconds');
    
    // Save state to storage
    this.savePollingState();
    
    this.startPollingInternal();
    this.showPollingFeedback('Auto refresh started (every 10 seconds)', 'success');
  }

  startPollingInternal() {
    // Update button appearance if button exists
    this.updatePollingButtonState();
    
    // Start the polling interval
    this.pollingInterval = setInterval(() => {
      console.log('Freelancer Bid Writer: Auto refreshing page...');
      // Check projects before reloading
      this.checkProjectsOnPageLoad();
      // Wait a moment for notification sound to play, then reload
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }, 20000); // 20 seconds
  }

  stopPolling() {
    if (!this.isPolling) return;
    
    this.isPolling = false;
    console.log('Freelancer Bid Writer: Stopping auto refresh');
    
    // Clear state from storage
    this.clearPollingState();
    
    // Clear the interval
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    
    // Update button appearance
    this.updatePollingButtonState();
    
    this.showPollingFeedback('Auto refresh stopped', 'info');
  }

  showPollingFeedback(message, type) {
    const feedback = document.createElement('div');
    feedback.className = `freelancer-polling-feedback ${type}`;
    feedback.textContent = message;
    feedback.style.cssText = `
      position: fixed;
      top: 70px;
      right: 20px;
      z-index: 10001;
      background: ${type === 'success' ? '#4CAF50' : type === 'error' ? '#f44336' : '#2196F3'};
      color: white;
      padding: 8px 16px;
      border-radius: 4px;
      font-size: 14px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    `;
    
    document.body.appendChild(feedback);
    
    setTimeout(() => {
      feedback.remove();
    }, 3000);
  }

  async restorePollingState() {
    console.log('Freelancer Bid Writer: Attempting to restore polling state');
    
    try {
      const result = await chrome.storage.local.get(['freelancer_polling_active', 'freelancer_polling_url']);
      
      // Only restore if we're on the same URL (or similar project listing page)
      if (result.freelancer_polling_active && 
          result.freelancer_polling_url && 
          this.isProjectListingPage()) {
        
        console.log('Freelancer Bid Writer: Restoring polling state');
        this.isPolling = true;
        
        // Wait a bit for the page to load, then start polling
        setTimeout(() => {
          if (this.isProjectListingPage()) {
            this.startPollingInternal();
            // Show a subtle feedback that polling was restored
            this.showPollingFeedback('Auto refresh resumed', 'success');
            
            // Ensure button state is updated after injection
            setTimeout(() => {
              this.updatePollingButtonState();
            }, 500);
          }
        }, 2000);
      }
    } catch (error) {
      console.log('Freelancer Bid Writer: Could not restore polling state:', error);
    }
  }

  async clearPollingState() {
    try {
      await chrome.storage.local.remove(['freelancer_polling_active', 'freelancer_polling_url']);
    } catch (error) {
      console.log('Freelancer Bid Writer: Could not clear polling state:', error);
    }
  }

  cleanup() {
    console.log('Freelancer Bid Writer: Cleaning up...');
    
    // Stop polling
    // this.stopPolling();
    
    // Clear URL monitoring interval
    if (this.urlCheckInterval) {
      clearInterval(this.urlCheckInterval);
      this.urlCheckInterval = null;
    }
    
    // Remove all injected elements
    const elements = document.querySelectorAll(
      '.freelancer-ai-bid-btn, .freelancer-ai-btn-container, .freelancer-polling-btn, .freelancer-polling-container, .freelancer-polling-header-container, .freelancer-audio-prompt'
    );
    elements.forEach(el => el.remove());
    
    // Reset state
    this.isInjected = false;
    this.isPollingButtonInjected = false;
    this.isPolling = false;
  }

  // New project monitoring functionality
  extractTopProjects() {
    const projects = [];
    
    // Updated selectors for the actual freelancer.in structure
    const projectSelectors = [
      'fl-project-contest-card.ProjectCard',
      '.ProjectCard',
      'a[href*="/projects/"]',
      '.Card',
      '[data-testid="project-card"]'
    ];
    
    let projectElements = [];
    for (const selector of projectSelectors) {
      projectElements = document.querySelectorAll(selector);
      if (projectElements.length > 0) {
        console.log('Freelancer Bid Writer: Found projects with selector:', selector);
        break;
      }
    }
    
    console.log('Freelancer Bid Writer: Found', projectElements.length, 'project elements');
    
    // Extract top 2 projects
    for (let i = 0; i < Math.min(2, projectElements.length); i++) {
      const projectElement = projectElements[i];
      const project = this.extractProjectData(projectElement);
      if (project) {
        projects.push(project);
      }
    }
    
    return projects;
  }

  extractProjectData(projectElement) {
    try {
      const project = {
        title: '',
        timePosted: '',
        bidCount: 0,
        clientRating: '',
        element: projectElement
      };

      // Extract title - updated for actual freelancer.in structure
      const titleSelectors = [
        'fl-heading h2',
        'h2[data-weight="bold"]',
        '.Title-text h2',
        'h2',
        '.JobSearchCard-primary-heading a',
        '.Card-heading a',
        'a[data-testid="project-title"]'
      ];
      
      for (const selector of titleSelectors) {
        const titleElement = projectElement.querySelector(selector);
        if (titleElement) {
          project.title = titleElement.textContent.trim();
          console.log('Freelancer Bid Writer: Found title with selector:', selector, ':', project.title);
          break;
        }
      }

      // Extract time posted - updated for actual structure
      const timeSelectors = [
        'fl-relative-time span',
        'fl-relative-time',
        '.UrgentProject fl-relative-time',
        '.UrgentProject span',
        'span:contains("ago")',
        '.JobSearchCard-primary-heading-days',
        '.Card-time',
        '.time-posted',
        '[data-testid="time-posted"]'
      ];
      
      for (const selector of timeSelectors) {
        const timeElement = projectElement.querySelector(selector);
        if (timeElement) {
          const timeText = timeElement.textContent.trim();
          if (timeText.includes('minute') || timeText.includes('second') || timeText.includes('hour') || timeText.includes('day')) {
            project.timePosted = timeText;
            console.log('Freelancer Bid Writer: Found time with selector:', selector, ':', project.timePosted);
            break;
          }
        }
      }

      // Extract bid count - updated for actual structure
      const bidSelectors = [
        '.BidEntryData [class*="NativeElement"]',
        '.BidEntryData div',
        'fl-text.BidEntryData div',
        '.JobSearchCard-secondary-price',
        '.Card-bids',
        '[data-testid="bid-count"]'
      ];
      
      for (const selector of bidSelectors) {
        const bidElement = projectElement.querySelector(selector);
        if (bidElement) {
          const bidText = bidElement.textContent.trim();
          console.log('Freelancer Bid Writer: Checking bid text:', bidText);
          if (bidText.includes('bid')) {
            const bidMatch = bidText.match(/(\d+)\s*bid/);
            if (bidMatch) {
              project.bidCount = parseInt(bidMatch[1]);
              console.log('Freelancer Bid Writer: Found bid count with selector:', selector, ':', project.bidCount);
              break;
            }
          }
        }
      }

      // Extract client rating
      const ratingSelectors = [
        '.UserAccountDisplayCard-data [class*="star"]',
        '.UserAccountDisplayCard [class*="rating"]', 
        '.EmployerCard [class*="star"]',
        '.ClientCard [class*="rating"]',
        '[class*="star"][class*="rating"]',
        '.rating-stars',
        '[data-testid="client-rating"]'
      ];
      
      for (const selector of ratingSelectors) {
        const ratingElement = projectElement.querySelector(selector);
        if (ratingElement) {
          const ratingText = ratingElement.textContent.trim();
          const ratingMatch = ratingText.match(/(\d+(?:\.\d+)?)\s*\/?\s*(?:5|star|stars?)?/i);
          if (ratingMatch) {
            project.clientRating = ratingMatch[1] + '/5';
            console.log('Freelancer Bid Writer: Found client rating with selector:', selector, ':', project.clientRating);
            break;
          }
        }
      }

      // If no specific rating found, look for star patterns in the entire element
      if (!project.clientRating) {
        const allText = projectElement.textContent;
        const starMatch = allText.match(/(\d+(?:\.\d+)?)\s*(?:stars?|star|\/5)/i);
        if (starMatch) {
          project.clientRating = starMatch[1] + '/5';
          console.log('Freelancer Bid Writer: Found client rating in text:', project.clientRating);
        } else {
          project.clientRating = 'N/A';
        }
      }

      console.log('Freelancer Bid Writer: Extracted project:', project);
      return project;
    } catch (error) {
      console.error('Freelancer Bid Writer: Error extracting project data:', error);
      return null;
    }
  }

  isProjectRecent(timePosted) {
    if (!timePosted) return false;
    // Parse time posted text (e.g., "1 minute", "1 minute ago", "30 seconds ago", "2 hours ago")
    const lowerTime = timePosted.toLowerCase();
    
    console.log('Freelancer Bid Writer: Checking if recent:', timePosted);
    
    // Check for seconds
    if (lowerTime.includes('second')) {
      console.log('Freelancer Bid Writer: Project posted in seconds - considered recent');
      return true; // Any seconds count as recent
    }
    
    // Check for minutes
    if (lowerTime.includes('minute')) {
      const minuteMatch = lowerTime.match(/(\d+)\s*minute/);
      if (minuteMatch) {
        const minutes = parseInt(minuteMatch[1]);
        const isRecent = minutes <= 10;
        console.log('Freelancer Bid Writer: Project posted', minutes, 'minutes ago, recent:', isRecent);
        return isRecent; // 2 minutes or less
      }
      // If we can't parse the number but it says "minute", assume it's 1 minute
      console.log('Freelancer Bid Writer: Found "minute" without number, assuming recent');
      return true;
    }
    
    // Check for "just now", "now", etc.
    if (lowerTime.includes('just now') || lowerTime.includes('now')) {
      console.log('Freelancer Bid Writer: Project posted just now - considered recent');
      return true;
    }
    
    // If it mentions hours, days, weeks, etc., it's not recent
    if (lowerTime.includes('hour') || lowerTime.includes('day') || 
        lowerTime.includes('week') || lowerTime.includes('month')) {
      console.log('Freelancer Bid Writer: Project posted in hours/days/weeks - not recent');
      return false;
    }
    
    console.log('Freelancer Bid Writer: Could not determine if recent, assuming not recent');
    return false;
  }

  checkProjectCriteria(projects) {
    const qualifyingProjects = [];
    
    for (const project of projects) {
      const isRecent = this.isProjectRecent(project.timePosted);
      const hasLowBids = project.bidCount <= 20;
      
      console.log('Freelancer Bid Writer: Checking project:', {
        title: project.title,
        timePosted: project.timePosted,
        bidCount: project.bidCount,
        isRecent,
        hasLowBids
      });
      
      if (isRecent && hasLowBids) {
        qualifyingProjects.push(project);
      }
    }
    
    return qualifyingProjects;
  }


  sendNotificationToBackground() {
    try {
      // Send message to background script to handle notification
      chrome.runtime.sendMessage({
        action: 'playNotification',
        data: {
          title: 'New Qualifying Freelancer Project!',
          message: 'Found a recent project with low bid count on freelancer.in'
        }
      }, (response) => {
        if (chrome.runtime.lastError) {
          console.log('Freelancer Bid Writer: Background script not available:', chrome.runtime.lastError.message);
        } else {
          console.log('Freelancer Bid Writer: Notification sent to background script');
        }
      });
    } catch (error) {
      console.error('Freelancer Bid Writer: Error sending notification to background:', error);
    }
  }

  async showBrowserNotification(projectData = null) {
    try {
      console.log('Freelancer Bid Writer: Attempting to show browser notification...');
      console.log('Freelancer Bid Writer: Notification support:', 'Notification' in window);
      console.log('Freelancer Bid Writer: Current permission:', Notification.permission);

      if (!('Notification' in window)) {
        console.log('Freelancer Bid Writer: Browser notifications not supported');
        return false;
      }

      // Request permission if not already granted
      if (Notification.permission === 'default') {
        console.log('Freelancer Bid Writer: Requesting notification permission...');
        const permission = await Notification.requestPermission();
        console.log('Freelancer Bid Writer: Permission result:', permission);
      }

      if (Notification.permission === 'granted') {
        console.log('Freelancer Bid Writer: Creating notification...');
        
        // Prepare notification content
        let title = '?? New Freelancer Project Alert!';
        let body = 'Found a recent project with low bid count. Check freelancer.in now!';
        
        if (projectData) {
          title = `${projectData.title || 'New Project'}`;
          body = `${projectData.timePosted || 'Recently posted'} | ${projectData.bidCount || 0} bids | Client: ${projectData.clientRating || 'N/A'}`;
        }
        
        const notification = new Notification(title, {
          body: body,
          tag: 'freelancer-project-alert-' + Date.now(), // Make unique to avoid blocking
          requireInteraction: false, // Don't require interaction for better UX
          silent: false, // Explicitly allow sound
          vibrate: [200, 100, 200] // Add vibration for mobile
        });
        
        // Play notification audio file
        try {
          const audio = new Audio(chrome.runtime.getURL('notif.mp3'));
          audio.volume = 0.8;
          audio.play();
        } catch (error) {
          console.log('Freelancer Bid Writer: Could not play notification audio:', error);
        }

        console.log('Freelancer Bid Writer: Notification created successfully');

        // Auto-close after 8 seconds
        setTimeout(() => {
          notification.close();
          console.log('Freelancer Bid Writer: Notification auto-closed');
        }, 8000);

        // Handle click to focus freelancer.in tab
        notification.onclick = () => {
          console.log('Freelancer Bid Writer: Notification clicked');
          window.focus();
          notification.close();
        };

        // Handle errors
        notification.onerror = (error) => {
          console.error('Freelancer Bid Writer: Notification error:', error);
        };

        // Handle show event
        notification.onshow = () => {
          console.log('Freelancer Bid Writer: Notification displayed successfully');
        };

        return true;
      } else {
        console.log('Freelancer Bid Writer: Notification permission denied:', Notification.permission);
        return false;
      }
    } catch (error) {
      console.error('Freelancer Bid Writer: Error showing browser notification:', error);
      return false;
    }
  }

  checkProjectsOnPageLoad() {
    // Only check if we're on a project listing page
    if (!this.isProjectListingPage()) {
      console.log('Freelancer Bid Writer: Not on project listing page, skipping check. URL:', window.location.href);
      return;
    }
    
    console.log('Freelancer Bid Writer: Checking projects for notification criteria...');
    
    // Wait a bit for the page to fully load
    setTimeout(() => {
      try {
        const topProjects = this.extractTopProjects();
        console.log('Freelancer Bid Writer: Extracted', topProjects.length, 'projects:', topProjects);
        
        if (topProjects.length > 0) {
          const qualifyingProjects = this.checkProjectCriteria(topProjects);
          
          if (qualifyingProjects.length > 0) {
            console.log('Freelancer Bid Writer: Found', qualifyingProjects.length, 'qualifying projects!', qualifyingProjects);
            this.showBrowserNotification(qualifyingProjects[0]); // Pass the first qualifying project data
 
            // Show a visual indication as well
            // this.showProjectNotification(qualifyingProjects);
          } else {
            console.log('Freelancer Bid Writer: No qualifying projects found');
          }
        } else {
          console.log('Freelancer Bid Writer: No projects extracted, checking page structure...');
          // Debug: log what elements we can find
          const allCards = document.querySelectorAll('fl-project-contest-card, .ProjectCard, .Card');
          console.log('Freelancer Bid Writer: Found', allCards.length, 'potential project cards');
          if (allCards.length > 0) {
            console.log('Freelancer Bid Writer: First card HTML:', allCards[0].outerHTML.substring(0, 500));
          }
        }
      } catch (error) {
        console.error('Freelancer Bid Writer: Error in checkProjectsOnPageLoad:', error);
      }
    }, 3000); // Wait 3 seconds for page to load
  }

  // // Test function to manually trigger notifications
  // testFreelancerNotification() {
  //   console.log('Freelancer Bid Writer: Testing notification system...');
  //   this.playNotificationSound();
  //   this.showProjectNotification([{
  //     title: 'Test Project',
  //     timePosted: '1 minute ago',
  //     bidCount: 5
  //   }]);
  // }

  // Test function to check notification permissions and system
  async checkFreelancerNotificationStatus() {
    console.log('=== Freelancer Notification System Status ===');
    console.log('Browser notification support:', 'Notification' in window);
    console.log('Current permission:', Notification?.permission);
    console.log('Audio context available:', !!this.audioContext);
    console.log('Preloaded audio available:', !!this.preloadedAudio);
    
    // Test browser notification
    if (Notification?.permission === 'granted') {
      console.log('Testing browser notification...');
      const testNotification = new Notification('Test Notification', {
        body: 'This is a test of the freelancer notification system',
        silent: false
      });
      setTimeout(() => testNotification.close(), 3000);
    } else {
      console.log('Browser notifications not granted. Permission:', Notification?.permission);
    }
    
    // Test background notification
    console.log('Testing background notification...');
    this.sendNotificationToBackground();
    
    return {
      browserNotifications: Notification?.permission === 'granted',
      audioContext: !!this.audioContext,
      preloadedAudio: !!this.preloadedAudio
    };
  }
}

// Ensure single instance
if (!window.freelancerBidInjector) {
  console.log('Freelancer Bid Writer: Content script loaded');
  window.freelancerBidInjector = new FreelancerBidInjector();
  
  // Add global testing functions for notifications
  window.testFreelancerNotification = () => {
    console.log('Freelancer Bid Writer: Testing notification system...');
    window.freelancerBidInjector.playNotificationSound();
    window.freelancerBidInjector.showProjectNotification([
      { title: 'Test Project 1', timePosted: '1 minute', bidCount: 5 },
      { title: 'Test Project 2', timePosted: '30 seconds', bidCount: 3 }
    ]);
  };
  
  window.checkFreelancerNotificationStatus = () => {
    return window.freelancerBidInjector.checkFreelancerNotificationStatus();
  };

  console.log('Freelancer Bid Writer: Test functions available:');
  console.log('- testFreelancerNotification() - Test full notification system');
  console.log('- testFreelancerAudio() - Test audio file only');
  console.log('- enableFreelancerAudio() - Manually enable audio permissions');
  console.log('- checkFreelancerAudioStatus() - Check current audio permission status');
  console.log('- checkFreelancerNotificationStatus() - Check notification system status');
} else {
  console.log('Freelancer Bid Writer: Instance already exists, reinitializing');
  window.freelancerBidInjector.init();
}