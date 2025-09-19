// DOMMonitor Module - Handles DOM observation and monitoring
// This module manages mutation observers, element waiting, and DOM change detection

class DOMMonitor {
  constructor(onSignificantChange) {
    this.onSignificantChange = onSignificantChange; // Callback for significant DOM changes
    this.observer = null;
    this.isSetup = false;
    this.retryCount = 0;
    this.maxRetries = 10;
  }

  // Main DOM observation setup
  observePageChanges() {
    const setupObserver = () => {
      try {
        if (!document.body) {
          if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            setTimeout(setupObserver, 100);
          } else {
          }
          return;
        }

        // Clean up existing observer if any
        if (this.observer) {
          this.observer.disconnect();
        }

        this.observer = new MutationObserver((mutations) => {
          const significantChange = this.detectSignificantChange(mutations);
          
          if (significantChange && typeof this.onSignificantChange === 'function') {
            // Debounce the callback to avoid too frequent calls
            if (this.changeTimeout) {
              clearTimeout(this.changeTimeout);
            }
            
            this.changeTimeout = setTimeout(() => {
              this.onSignificantChange();
              this.changeTimeout = null;
            }, 500);
          }
        });

        this.observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: false, // Don't watch attribute changes for performance
          characterData: false // Don't watch text changes for performance
        });
        
        this.isSetup = true;
        
      } catch (error) {
        // Retry after a delay
        if (this.retryCount < this.maxRetries) {
          this.retryCount++;
          setTimeout(setupObserver, 1000);
        }
      }
    };

    // Setup observer when DOM is ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', setupObserver);
    } else {
      setupObserver();
    }
  }

  // Detect if DOM changes are significant enough to trigger re-injection
  detectSignificantChange(mutations) {
    for (const mutation of mutations) {
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // Check if it's a significant element that might affect injection
            if (this.isSignificantNode(node)) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  // Determine if a DOM node is significant for injection purposes
  isSignificantNode(node) {
    // Check direct node significance
    if (node.tagName === 'FORM' || 
        node.tagName === 'TEXTAREA' || 
        node.tagName === 'MAIN' ||
        node.tagName === 'SECTION') {
      return true;
    }

    // Check if node contains significant elements
    if (node.querySelector && (
        node.querySelector('textarea') ||
        node.querySelector('form') ||
        node.querySelector('[class*="project"]') ||
        node.querySelector('[class*="bid"]') ||
        node.querySelector('[class*="search"]'))) {
      return true;
    }

    // Check class-based significance
    if (node.classList) {
      const significantClasses = [
        'main-content',
        'project-details',
        'project-content',
        'bid-form',
        'search-results',
        'project-list',
        'project-card',
        'content-area',
        'page-content'
      ];

      for (const className of significantClasses) {
        if (node.classList.contains(className) || 
            Array.from(node.classList).some(cls => cls.includes(className))) {
          return true;
        }
      }
    }

    // Check if node has significant size (likely a major content change)
    if (node.offsetHeight && node.offsetHeight > 100) {
      return true;
    }

    return false;
  }

  // Wait for a specific element to appear in the DOM
  waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      // Check if element already exists
      const existingElement = document.querySelector(selector);
      if (existingElement) {
        resolve(existingElement);
        return;
      }

      const startTime = Date.now();
      let observer;

      const checkForElement = () => {
        const element = document.querySelector(selector);
        if (element) {
          if (observer) observer.disconnect();
          resolve(element);
          return;
        }

        // Check timeout
        if (Date.now() - startTime > timeout) {
          if (observer) observer.disconnect();
          reject(new Error(`Element ${selector} not found within ${timeout}ms`));
          return;
        }
      };

      // Set up observer for dynamic content
      observer = new MutationObserver(() => {
        checkForElement();
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      // Also check periodically in case observer misses something
      const intervalCheck = setInterval(() => {
        checkForElement();
        
        if (Date.now() - startTime > timeout) {
          clearInterval(intervalCheck);
        }
      }, 500);

      // Cleanup interval when promise resolves/rejects
      const originalResolve = resolve;
      const originalReject = reject;
      
      resolve = (...args) => {
        clearInterval(intervalCheck);
        originalResolve(...args);
      };
      
      reject = (...args) => {
        clearInterval(intervalCheck);
        originalReject(...args);
      };
    });
  }

  // Wait for multiple elements to appear
  waitForElements(selectors, timeout = 10000) {
    const promises = selectors.map(selector => 
      this.waitForElement(selector, timeout).catch(() => null)
    );
    
    return Promise.all(promises).then(results => 
      results.filter(result => result !== null)
    );
  }

  // Wait for DOM to be ready
  waitForDOMReady() {
    return new Promise((resolve) => {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', resolve);
      } else {
        resolve();
      }
    });
  }

  // Wait for page to be fully loaded
  waitForPageLoad() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        window.addEventListener('load', resolve);
      }
    });
  }

  // Check if an element is visible and interactable
  isElementReady(element) {
    if (!element) return false;
    
    return element.offsetParent !== null && // Element is visible
           element.offsetWidth > 0 && 
           element.offsetHeight > 0 &&
           !element.disabled && // Element is not disabled
           element.style.display !== 'none' &&
           element.style.visibility !== 'hidden';
  }

  // Wait for an element to become ready (visible and interactable)
  waitForElementReady(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();

      const checkElement = () => {
        const element = document.querySelector(selector);
        
        if (element && this.isElementReady(element)) {
          resolve(element);
          return;
        }

        if (Date.now() - startTime > timeout) {
          reject(new Error(`Element ${selector} not ready within ${timeout}ms`));
          return;
        }

        // Check again after a short delay
        setTimeout(checkElement, 100);
      };

      checkElement();
    });
  }

  // Observe changes to a specific element
  observeElement(element, callback, options = {}) {
    if (!element || typeof callback !== 'function') {
      console.warn('DOMMonitor: Invalid element or callback for observeElement');
      return null;
    }

    const observer = new MutationObserver((mutations) => {
      callback(mutations, element);
    });

    const defaultOptions = {
      childList: true,
      attributes: true,
      characterData: true,
      subtree: false
    };

    observer.observe(element, { ...defaultOptions, ...options });
    
    return observer;
  }

  // Get element statistics for debugging
  getElementStats(selector) {
    const elements = document.querySelectorAll(selector);
    const stats = {
      count: elements.length,
      visible: 0,
      ready: 0,
      elements: []
    };

    elements.forEach((element, index) => {
      const isVisible = element.offsetParent !== null;
      const isReady = this.isElementReady(element);
      
      if (isVisible) stats.visible++;
      if (isReady) stats.ready++;
      
      stats.elements.push({
        index,
        tagName: element.tagName,
        className: element.className,
        id: element.id,
        isVisible,
        isReady,
        offsetHeight: element.offsetHeight,
        offsetWidth: element.offsetWidth
      });
    });

    return stats;
  }

  // Clean up and disconnect observers
  cleanup() {
    
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    if (this.changeTimeout) {
      clearTimeout(this.changeTimeout);
      this.changeTimeout = null;
    }

    this.isSetup = false;
    this.retryCount = 0;
  }

  // Get current status
  getStatus() {
    return {
      isSetup: this.isSetup,
      hasObserver: !!this.observer,
      retryCount: this.retryCount,
      documentReady: document.readyState,
      bodyExists: !!document.body
    };
  }
}
window.DOMMonitor = DOMMonitor;
