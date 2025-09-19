// PollingManager Module - Handles all polling and auto-refresh functionality  
// This module manages auto-refresh polling, project check scheduling, and polling state

class PollingManager {
  constructor(storageManager, onProjectCheck) {
    this.storageManager = storageManager;
    this.onProjectCheck = onProjectCheck; // Callback for project checking
    
    // Polling state
    this.isPolling = false;
    this.pollingInterval = null;
    this.pollingStateRestored = false;
    
    // Project check scheduling (debouncing)
    this.projectCheckTimeout = null;
    this.projectCheckPending = false;
    this.projectCheckCompleted = false;
    this.currentPageUrl = '';
  }

  scheduleProjectCheck(delay = 3000) {
    // Clear any existing timeout to debounce multiple calls
    if (this.projectCheckTimeout) {
      clearTimeout(this.projectCheckTimeout);
    }
    
    // Set new timeout
    this.projectCheckTimeout = setTimeout(() => {
      if (typeof this.onProjectCheck === 'function') {
        this.onProjectCheck();
      }
      this.projectCheckTimeout = null;
    }, delay);
    
  }

  startPolling() {
    if (this.isPolling) return;
    
    this.isPolling = true;
    
    // Save state to storage
    this.storageManager.savePollingState(this.isPolling, window.location.href);
    
    this.startPollingInternal();
    this.showPollingFeedback('Auto refresh started (every 20 seconds)', 'success');
  }

  startPollingInternal() {
    // Update button appearance if button exists
    this.updatePollingButtonState();
    
    // Start the polling interval
    this.pollingInterval = setInterval(() => {
      // Check projects before reloading
      if (typeof this.onProjectCheck === 'function') {
        this.onProjectCheck();
      }
      // Wait a moment for notification sound to play, then reload
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    }, 20000); // 20 seconds
  }

  stopPolling() {
    if (!this.isPolling) return;
    
    this.isPolling = false;
    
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
    }, 2000);
  }

  async restorePollingState() {
    
    try {
      const result = await chrome.storage.local.get(['freelancer_polling_active', 'freelancer_polling_url']);
      
      // Only restore if we're on the same URL (or similar project listing page)
      if (result.freelancer_polling_active && 
          result.freelancer_polling_url && 
          this.isProjectListingPage()) {
        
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
    }
  }

  async clearPollingState() {
    try {
      await chrome.storage.local.remove(['freelancer_polling_active', 'freelancer_polling_url']);
    } catch (error) {
    }
  }

  // Helper method to check if on project listing page
  isProjectListingPage() {
    const url = window.location.href;
    return url.includes('freelancer.in') && (
      url.includes('/search/projects') ||
      url.includes('/project-browse') ||
      url.includes('/browse/projects') ||
      url.match(/freelancer\.in\/?$/) ||
      url.includes('/contests/')
    );
  }

  // Method to be called by UI components (polling button)
  updatePollingButtonState() {
    // This will be called to update button appearance
    // The actual button reference will be passed from UI module
    if (typeof this.onUpdateButtonState === 'function') {
      this.onUpdateButtonState(this.isPolling);
    }
  }

  // Set callback for button state updates
  setButtonStateCallback(callback) {
    this.onUpdateButtonState = callback;
  }

  // Getters for current state
  getPollingState() {
    return {
      isPolling: this.isPolling,
      pollingInterval: !!this.pollingInterval,
      projectCheckPending: this.projectCheckPending,
      projectCheckCompleted: this.projectCheckCompleted
    };
  }

  // Reset project check state (called on page changes)
  resetProjectCheckState() {
    this.projectCheckCompleted = false;
    this.projectCheckPending = false;
    this.currentPageUrl = window.location.href;
  }

  // Clean up on page unload
  cleanup() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
    
    if (this.projectCheckTimeout) {
      clearTimeout(this.projectCheckTimeout);
      this.projectCheckTimeout = null;
    }
  }
}
window.PollingManager = PollingManager;
