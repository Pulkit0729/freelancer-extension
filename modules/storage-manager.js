// Storage Manager Module
// Handles all Chrome storage operations for the extension

class StorageManager {
  constructor() {
    this.processedProjectIds = new Set();
  }

  // Polling state management
  async savePollingState(isPolling, currentUrl) {
    try {
      const state = {
        freelancer_polling_active: isPolling,
        freelancer_polling_url: currentUrl
      };
      await chrome.storage.local.set(state);
    } catch (error) {
    }
  }

  // Project IDs management
  async loadProcessedProjectIds() {
    try {
      const result = await chrome.storage.local.get(['freelancer_processed_project_ids']);
      if (result.freelancer_processed_project_ids) {
        this.processedProjectIds = new Set(result.freelancer_processed_project_ids);
      }
    } catch (error) {
      this.processedProjectIds = new Set();
    }
  }

  async saveProcessedProjectIds() {
    try {
      await chrome.storage.local.set({
        freelancer_processed_project_ids: Array.from(this.processedProjectIds)
      });
    } catch (error) {
    }
  }

  async addProcessedProjectId(projectId) {
    if (projectId) {
      this.processedProjectIds.add(projectId);
      // Keep only the last 100 processed project IDs to prevent storage bloat
      if (this.processedProjectIds.size > 100) {
        const idsArray = Array.from(this.processedProjectIds);
        this.processedProjectIds = new Set(idsArray.slice(-100));
      }
      await this.saveProcessedProjectIds();
    }
  }

  // Check if a project ID has been processed
  hasProcessedProjectId(projectId) {
    return this.processedProjectIds.has(projectId);
  }

  // Debug method to check processed projects
  getProcessedProjectsInfo() {
    return {
      count: this.processedProjectIds.size,
      ids: Array.from(this.processedProjectIds),
      lastFive: Array.from(this.processedProjectIds).slice(-5)
    };
  }

  // Method to clear processed project IDs (for testing)
  async clearProcessedProjectIds() {
    this.processedProjectIds.clear();
    await this.saveProcessedProjectIds();
  }
}

// Export for use in content script
window.StorageManager = StorageManager;
