// Content script for Freelancer Bid Writer extension
class FreelancerBidInjector {
  constructor() {
    this.isInjected = false;
    this.bidButton = null;
    this.retryCount = 0;
    this.maxRetries = 15;
    this.urlCheckInterval = null;
    this.currentUrl = window.location.href;
    
    console.log('Freelancer Bid Writer: Initializing on', this.currentUrl);
    
    // Start immediately and aggressively
    this.init();
    this.startUrlMonitoring();
  }

  init() {
    // Multiple initialization attempts
    this.attemptInjection();
    
    // Wait for different loading states
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.attemptInjection());
    }
    
    window.addEventListener('load', () => this.attemptInjection());
    
    // Continuous attempts for dynamic content
    setTimeout(() => this.attemptInjection(), 500);
    setTimeout(() => this.attemptInjection(), 1000);
    setTimeout(() => this.attemptInjection(), 2000);
    setTimeout(() => this.attemptInjection(), 4000);
    setTimeout(() => this.attemptInjection(), 6000);
    setTimeout(() => this.attemptInjection(), 8000);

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
      
      // Remove existing buttons
      const existingButtons = document.querySelectorAll('.freelancer-ai-bid-btn, .freelancer-ai-btn-container');
      existingButtons.forEach(btn => btn.remove());
      
      // Try injection multiple times with different delays
      this.attemptInjection();
      setTimeout(() => this.attemptInjection(), 500);
      setTimeout(() => this.attemptInjection(), 1000);
      setTimeout(() => this.attemptInjection(), 2000);
      setTimeout(() => this.attemptInjection(), 4000);
      setTimeout(() => this.attemptInjection(), 6000);
    }
  }

  attemptInjection() {
    if (!this.shouldInjectOnCurrentPage()) {
      console.log('Freelancer Bid Writer: Not a project page, skipping injection');
      return;
    }
    
    this.injectBidButton();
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
}

// Ensure single instance
if (!window.freelancerBidInjector) {
  console.log('Freelancer Bid Writer: Content script loaded');
  window.freelancerBidInjector = new FreelancerBidInjector();
} else {
  console.log('Freelancer Bid Writer: Instance already exists, reinitializing');
  window.freelancerBidInjector.init();
}