// Popup script for Freelancer Bid Writer extension
class PopupManager {
  constructor() {
    this.form = document.getElementById('configForm');
    this.apiKeyInput = document.getElementById('apiKey');
    this.saveBtn = document.getElementById('saveBtn');
    this.statusDiv = document.getElementById('status');
    
    this.init();
  }

  init() {
    // Load existing API key
    this.loadApiKey();
    
    // Bind event listeners
    this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    this.apiKeyInput.addEventListener('input', () => this.validateInput());
  }

  async loadApiKey() {
    try {
      const result = await chrome.storage.sync.get(['openrouterApiKey']);
      if (result.openrouterApiKey) {
        // Show masked version of the key
        const maskedKey = this.maskApiKey(result.openrouterApiKey);
        this.apiKeyInput.placeholder = maskedKey;
        this.showStatus('API key is configured', 'success');
      }
    } catch (error) {
      console.error('Error loading API key:', error);
    }
  }

  maskApiKey(key) {
    if (!key || key.length < 8) return 'sk-or-v1-...';
    const start = key.substring(0, 8);
    const end = key.substring(key.length - 4);
    return `${start}...${end}`;
  }

  validateInput() {
    const value = this.apiKeyInput.value.trim();
    const isValid = value.startsWith('sk-or-v1-') && value.length > 20;
    
    if (value && !isValid) {
      this.showStatus('Invalid API key format. Should start with "sk-or-v1-"', 'error');
    } else if (this.statusDiv.textContent.includes('Invalid')) {
      this.hideStatus();
    }
  }

  async handleSubmit(e) {
    e.preventDefault();
    
    const apiKey = this.apiKeyInput.value.trim();
    
    if (!apiKey) {
      this.showStatus('Please enter your OpenRouter API key', 'error');
      return;
    }

    if (!apiKey.startsWith('sk-or-v1-')) {
      this.showStatus('Invalid API key format. Should start with "sk-or-v1-"', 'error');
      return;
    }

    // Show loading state
    this.saveBtn.disabled = true;
    this.saveBtn.textContent = 'Saving...';

    try {
      // Test the API key first
      await this.testApiKey(apiKey);
      
      // Save the API key
      const response = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          action: 'saveApiKey',
          apiKey: apiKey
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(response);
          }
        });
      });

      if (response.success) {
        this.showStatus('API key saved successfully!', 'success');
        this.apiKeyInput.value = '';
        this.apiKeyInput.placeholder = this.maskApiKey(apiKey);
        
        // Auto-close popup after success
        setTimeout(() => {
          window.close();
        }, 1500);
      } else {
        throw new Error(response.error);
      }

    } catch (error) {
      console.error('Error saving API key:', error);
      this.showStatus(`Error: ${error.message}`, 'error');
    } finally {
      this.saveBtn.disabled = false;
      this.saveBtn.textContent = 'Save Configuration';
    }
  }

  async testApiKey(apiKey) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid API key');
        } else if (response.status === 403) {
          throw new Error('API key does not have required permissions');
        } else {
          throw new Error('API key validation failed');
        }
      }

      return true;
    } catch (error) {
      if (error.message.includes('fetch')) {
        // Network error - assume key might be valid
        console.warn('Could not validate API key due to network error');
        return true;
      }
      throw error;
    }
  }

  showStatus(message, type) {
    this.statusDiv.textContent = message;
    this.statusDiv.className = `status ${type}`;
    this.statusDiv.style.display = 'block';
  }

  hideStatus() {
    this.statusDiv.style.display = 'none';
  }
}

// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new PopupManager();
});

// Handle external links
document.addEventListener('click', (e) => {
  if (e.target.tagName === 'A' && e.target.target === '_blank') {
    e.preventDefault();
    chrome.tabs.create({ url: e.target.href });
  }
});