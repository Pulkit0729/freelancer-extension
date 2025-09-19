// UIInjector Module - Handles all UI injection and button creation
// This module manages button injection, DOM manipulation, and UI element placement

class UIInjector {
  constructor(onTogglePolling, onGenerateBid, pollingManager) {
    this.onTogglePolling = onTogglePolling; // Callback for polling toggle
    this.onGenerateBid = onGenerateBid; // Callback for bid generation
    this.pollingManager = pollingManager; // Reference to polling manager
    
    // UI state
    this.isInjected = false;
    this.isPollingButtonInjected = false;
    this.bidButton = null;
    this.pollingButton = null;
    this.retryCount = 0;
    this.maxRetries = 15;
  }

  // Main injection methods
  injectBidButton() {
    if (this.isInjected) return;

    const textarea = this.findBidTextarea();
    if (!textarea) {
      this.retryCount++;
      if (this.retryCount < this.maxRetries) {
        setTimeout(() => this.injectBidButton(), 2000);
      } else {
      }
      return;
    }

    // Check if button already exists
    if (document.querySelector('.freelancer-ai-bid-btn')) {
      this.isInjected = true;
      return;
    }

    // Create the AI bid button
    this.bidButton = this.createBidButton(textarea);

    // Find the best place to insert the button
    const insertLocation = this.findInsertLocation(textarea);
    if (insertLocation) {
      insertLocation.appendChild(this.bidButton);
      this.isInjected = true;
    } else {
    }
  }

  injectPollingButton() {
    if (this.isPollingButtonInjected) return;

    // Check if button already exists
    if (document.querySelector('.freelancer-polling-btn')) {
      this.isPollingButtonInjected = true;
      return;
    }

    // Find a good location to inject the polling button
    const insertLocation = this.findPollingButtonLocation();
    if (!insertLocation) {
      setTimeout(() => this.injectPollingButton(), 2000);
      return;
    }

    // Create the polling button
    this.pollingButton = this.createPollingButton();

    // Set up callback for PollingManager to update button state
    if (this.pollingManager) {
      this.pollingManager.setButtonStateCallback(() => {
        this.updatePollingButtonState();
      });
    }

    // Set initial button state
    this.updatePollingButtonState();

    // Insert the button
    insertLocation.appendChild(this.pollingButton);
    this.isPollingButtonInjected = true;
    
  }

  // Button creation methods
  createBidButton(textarea) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'freelancer-ai-bid-btn';
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L13.09 8.26L22 12L13.09 15.74L12 22L10.91 15.74L2 12L10.91 8.26L12 2Z" fill="currentColor"/>
      </svg>
      <span>Write AI Bid</span>
    `;

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof this.onGenerateBid === 'function') {
        this.onGenerateBid(textarea);
      }
    });

    // Apply button styling
    this.applyBidButtonStyles(button);
    
    return button;
  }

  createPollingButton() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'freelancer-polling-btn';

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof this.onTogglePolling === 'function') {
        this.onTogglePolling();
      }
    });

    // Apply button styling
    this.applyPollingButtonStyles(button);
    
    return button;
  }

  // Button state management
  updatePollingButtonState() {
    if (!this.pollingButton || !this.pollingManager) return;
    
    const isPolling = this.pollingManager.getPollingState().isPolling;
    
    if (isPolling) {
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

  // DOM location finding methods
  findBidTextarea() {
    const selectors = [
      'textarea[name="description"]',
      'textarea[placeholder*="project"]',
      'textarea[placeholder*="requirements"]',
      'textarea[data-testid="bid-description"]',
      '#description',
      '.bid-form textarea',
      '.project-form textarea',
      'textarea[class*="description"]',
      'textarea[class*="bid"]'
    ];

    for (const selector of selectors) {
      const textarea = document.querySelector(selector);
      if (textarea && textarea.offsetParent !== null) {
        return textarea;
      }
    }

    // Fallback: look for any visible textarea
    const allTextareas = document.querySelectorAll('textarea');
    for (const textarea of allTextareas) {
      if (textarea.offsetParent !== null && textarea.offsetHeight > 50) {
        return textarea;
      }
    }

    return null;
  }

  findInsertLocation(textarea) {
    // Try to find the form container or parent element
    let parent = textarea.parentElement;
    
    // Traverse up to find a suitable container
    while (parent && parent !== document.body) {
      // Look for form-like containers
      if (parent.tagName === 'FORM' || 
          parent.className.includes('form') || 
          parent.className.includes('bid') ||
          parent.className.includes('container')) {
        
        // Create a button container if needed
        let buttonContainer = parent.querySelector('.freelancer-ai-btn-container');
        if (!buttonContainer) {
          buttonContainer = document.createElement('div');
          buttonContainer.className = 'freelancer-ai-btn-container';
          buttonContainer.style.cssText = `
            margin-top: 10px;
            display: flex;
            gap: 10px;
            align-items: center;
          `;
          
          // Insert after the textarea or at the end of the form
          const insertAfter = textarea.closest('div, .form-group, .field') || textarea;
          insertAfter.parentNode.insertBefore(buttonContainer, insertAfter.nextSibling);
        }
        
        return buttonContainer;
      }
      
      parent = parent.parentElement;
    }

    // Fallback: create container next to textarea
    const container = document.createElement('div');
    container.className = 'freelancer-ai-btn-container';
    container.style.cssText = `
      margin-top: 10px;
      display: flex;
      gap: 10px;
      align-items: center;
    `;
    
    textarea.parentNode.insertBefore(container, textarea.nextSibling);
    return container;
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

  // Styling methods
  applyBidButtonStyles(button) {
    button.style.cssText = `
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      z-index: 9999;
      position: relative;
    `;

    // Add hover effects
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'translateY(-1px)';
      button.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'translateY(0)';
      button.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
    });
  }

  applyPollingButtonStyles(button) {
    button.style.cssText = `
      background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: 500;
      display: flex;
      align-items: center;
      gap: 6px;
      transition: all 0.2s ease;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      z-index: 9999;
      position: relative;
    `;

    // Add hover effects
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'translateY(-1px)';
      button.style.boxShadow = '0 4px 8px rgba(0,0,0,0.15)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'translateY(0)';
      button.style.boxShadow = '0 2px 4px rgba(0,0,0,0.1)';
    });

    // Active state styling
    button.addEventListener('click', () => {
      setTimeout(() => {
        if (button.classList.contains('active')) {
          button.style.background = 'linear-gradient(135deg, #f44336 0%, #d32f2f 100%)';
        } else {
          button.style.background = 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)';
        }
      }, 100);
    });
  }

  // State management
  resetState() {
    this.isInjected = false;
    this.isPollingButtonInjected = false;
    this.retryCount = 0;
    this.bidButton = null;
    this.pollingButton = null;
  }

  // Cleanup
  removeAllButtons() {
    const elements = document.querySelectorAll(
      '.freelancer-ai-bid-btn, .freelancer-ai-btn-container, .freelancer-polling-btn, .freelancer-polling-container, .freelancer-polling-header-container'
    );
    elements.forEach(el => el.remove());
    this.resetState();
  }

  // Page type detection
  shouldInjectBidButton() {
    const url = window.location.href;
    return url.includes('freelancer.in') && 
           (url.includes('/projects/') || url.includes('/contest/'));
  }

  shouldInjectPollingButton() {
    const url = window.location.href;
    return url.includes('freelancer.in') && (
      url.includes('/search/projects') ||
      url.includes('/project-browse') ||
      url.includes('/browse/projects') ||
      url.match(/freelancer\.in\/?$/) ||
      url.includes('/contests/')
    );
  }

  // Main injection orchestration
  attemptInjection() {
    // Check for polling button injection
    if (this.shouldInjectPollingButton()) {
      this.injectPollingButton();
    }
    
    // Check for bid button injection
    if (this.shouldInjectBidButton()) {
      this.injectBidButton();
    }
    
    // Log if neither condition is met
    if (!this.shouldInjectPollingButton() && !this.shouldInjectBidButton()) {
    }
  }
}
window.UIInjector = UIInjector;
