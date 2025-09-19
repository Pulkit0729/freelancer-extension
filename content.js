// Content script for Freelancer Bid Writer extension
class FreelancerBidInjector {
  constructor() {
    this.isInjected = false;
    this.retryCount = 0;
    this.maxRetries = 15;
    this.currentUrl = window.location.href;
    
    // UI elements - project check state
    this.projectCheckTimeout = null;
    
    // Initialize storage manager
    this.storageManager = new StorageManager();
    
    // Initialize URL monitor with callback
    this.urlMonitor = new URLMonitor((oldUrl, newUrl) => {
      this.handleUrlChange(oldUrl, newUrl);
    });
    
    // Initialize project extractor
    this.projectExtractor = new ProjectExtractor();
    
    // Initialize notification manager
    this.notificationManager = new NotificationManager();
    
    // Initialize polling manager with dependencies
    this.pollingManager = new PollingManager(
      this.storageManager,
      () => this.checkProjectsOnPageLoad()
    );
    
    // Initialize client-side filtering
    this.clientSideFilter = new ClientSideFilter(this.storageManager, this.projectExtractor);
    this.filterUIInjector = new FilterUIInjector(this.clientSideFilter);
    
    // Initialize UI injector with callbacks
    this.uiInjector = new UIInjector(
      () => this.togglePolling(),
      (textarea) => this.generateAndInsertBid(textarea),
      this.pollingManager
    );
    
    // Initialize DOM monitor with callback
    this.domMonitor = new DOMMonitor(() => {
      this.uiInjector.attemptInjection();
      this.filterUIInjector.attemptInjection();
    });
        
    // Clean up on page unload
    window.addEventListener('beforeunload', () => {
      this.cleanup();
    });
    
    // Start immediately and aggressively
    this.init();
    
    // Load processed project IDs from storage
    this.storageManager.loadProcessedProjectIds();
    
    // Restore polling state after initialization
    setTimeout(() => {
      this.pollingManager.restorePollingState();
    }, 100);
  }


  init() {
    // Multiple initialization attempts
    this.attemptInjection();
    
    // Wait for different loading states
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.attemptInjection();
        if (this.pollingManager.isProjectListingPage()) {
          this.pollingManager.scheduleProjectCheck(1000);
        }
      });
    }
    
    window.addEventListener('load', () => {
      this.attemptInjection();
      if (this.pollingManager.isProjectListingPage()) {
        this.pollingManager.scheduleProjectCheck(2000);
      }
    });
    
    // Continuous attempts for dynamic content
    setTimeout(() => this.attemptInjection(), 500);
    setTimeout(() => this.attemptInjection(), 1000);
    setTimeout(() => this.attemptInjection(), 2000);
    setTimeout(() => this.attemptInjection(), 4000);
    setTimeout(() => this.attemptInjection(), 6000);
    setTimeout(() => this.attemptInjection(), 8000);

    // Also check projects after page loads (debounced) - only on project listing pages
    if (this.pollingManager.isProjectListingPage()) {
      // Apply filters first, then check for notifications on visible projects
      setTimeout(() => {
        this.clientSideFilter.applyFilters();
        // After filters are applied, check for notifications on visible projects only
        setTimeout(() => {
          this.pollingManager.scheduleProjectCheck(1000);
        }, 1000);
      }, 4000);
    }

    // Watch for dynamic content changes
    this.domMonitor.observePageChanges();
  }

  handleUrlChange(oldUrl, newUrl) {
    // URL change detected by URLMonitor
    this.currentUrl = newUrl;
    
    // Stop polling if we're leaving a project listing page
    if (!this.pollingManager.isProjectListingPage() && this.pollingManager.isPolling) {
      this.pollingManager.stopPolling();
    }
    
    // Reset project check state for new page
    this.projectCheckCompleted = false;
    this.currentPageUrl = newUrl;
    this.projectCheckPending = false;
    
    // Clear any pending project check
    if (this.projectCheckTimeout) {
      clearTimeout(this.projectCheckTimeout);
      this.projectCheckTimeout = null;
    }
    
    // Reset UI injection state
    this.uiInjector.resetState();
    this.filterUIInjector.resetState();
    this.pollingManager.resetProjectCheckState();
    
    // Remove existing buttons and filters using UIInjector and FilterUIInjector
    this.uiInjector.removeAllButtons();
    this.filterUIInjector.removeInjectedUI();
    
    // Try injection multiple times with different delays
    this.attemptInjection();
    setTimeout(() => this.attemptInjection(), 500);
    setTimeout(() => this.attemptInjection(), 1000);
    setTimeout(() => this.attemptInjection(), 2000);
    setTimeout(() => this.attemptInjection(), 4000);
    setTimeout(() => this.attemptInjection(), 6000);
    
    // Check projects on URL change for notification (debounced) - only on project listing pages
    if (this.pollingManager.isProjectListingPage()) {
      // Apply filters first, then check for notifications on visible projects
      setTimeout(() => {
        this.clientSideFilter.applyFilters();
        // After filters are applied, check for notifications on visible projects only
        setTimeout(() => {
          this.pollingManager.scheduleProjectCheck(1000);
        }, 1000);
      }, 2000);
    }
  }

  attemptInjection() {
    // Delegate to UIInjector for bid button injection
    this.uiInjector.attemptInjection();
    
    // Delegate to FilterUIInjector for filter UI injection
    this.filterUIInjector.attemptInjection();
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

  async generateAndInsertBid(textarea) {
    // Find the bid button in the DOM (managed by UI Injector)
    const bidButton = document.querySelector('.freelancer-ai-bid-btn');
    if (!bidButton || bidButton.disabled) return;

    // Show loading state
    bidButton.disabled = true;
    const originalContent = bidButton.innerHTML;
    bidButton.innerHTML = `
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
        this.showFeedback(bidButton, 'Bid generated successfully!', 'success');
      } else {
        throw new Error(response.error);
      }

    } catch (error) {
      console.error('Error generating bid:', error);
      this.showFeedback(bidButton, `Error: ${error.message}`, 'error');
    } finally {
      // Restore button state
      bidButton.disabled = false;
      bidButton.innerHTML = originalContent;
    }
  }

  showFeedback(button, message, type) {
    const feedback = document.createElement('div');
    feedback.className = `freelancer-ai-feedback ${type}`;
    feedback.textContent = message;
    
    if (button && button.parentElement) {
      button.parentElement.appendChild(feedback);
      
      setTimeout(() => {
        feedback.remove();
      }, 3000);
    }
  }

  togglePolling() {
    if (this.pollingManager.getPollingState().isPolling) {
      this.pollingManager.stopPolling();
    } else {
      this.pollingManager.startPolling();
    }
  }

  // Convenience methods for accessing storage manager functionality
  getProcessedProjectsInfo() {
    return this.storageManager.getProcessedProjectsInfo();
  }

  async clearProcessedProjectIds() {
    return await this.storageManager.clearProcessedProjectIds();
  }

  cleanup() {
    
    // Clean up polling manager
    if (this.pollingManager) {
      this.pollingManager.cleanup();
    }
    
    // Clear URL monitoring interval (now handled by URLMonitor)
    if (this.urlMonitor) {
      this.urlMonitor.cleanup();
    }
    
    // Clean up DOM monitoring
    if (this.domMonitor) {
      this.domMonitor.cleanup();
    }
    
    // Remove all injected elements using UIInjector
    if (this.uiInjector) {
      this.uiInjector.removeAllButtons();
    }
    
    // Clean up filter system
    if (this.clientSideFilter) {
      this.clientSideFilter.cleanup();
    }
    
    if (this.filterUIInjector) {
      this.filterUIInjector.cleanup();
    }
  }

  checkProjectsOnPageLoad() {
    // Only check if we're on a project listing page
    if (!this.pollingManager.isProjectListingPage()) {
      return;
    }
    
    // Check if we've already completed project checking for this page
    if (this.projectCheckCompleted && this.currentPageUrl === window.location.href) {
      return;
    }
    
    
    // Wait a bit for the page to fully load
    setTimeout(async () => {
      try {
        // First, apply client-side filters to hide unwanted projects
        console.log('Freelancer Bid Writer: Applying client-side filters before checking notifications...');
        this.clientSideFilter.applyFilters();
        
        // Wait a moment for filters to be applied
        setTimeout(async () => {
          // Now extract only visible projects (those not filtered out)
          const allProjectElements = this.clientSideFilter.extractAllProjects();
          const visibleProjectElements = allProjectElements.filter(element => {
            return element.style.display !== 'none';
          });
          
          console.log(`Freelancer Bid Writer: Found ${allProjectElements.length} total projects, ${visibleProjectElements.length} visible after filtering`);
          
          // Extract project data only from visible projects
          const visibleProjects = [];
          for (const element of visibleProjectElements) {
            const projectData = this.projectExtractor.extractProjectData(element);
            if (projectData) {
              visibleProjects.push(projectData);
            }
          }
          
          if (visibleProjects.length > 0) {
            // Filter out already processed projects
            const newProjects = visibleProjects.filter(project => {
              if (!project.id) {
                return true; // Process projects without ID as fallback
              }
              const isNew = !this.storageManager.hasProcessedProjectId(project.id);
              if (!isNew) {
              }
              return isNew;
            });
            
            
            if (newProjects.length > 0) {
              const qualifyingProjects = this.projectExtractor.checkProjectCriteria(newProjects);
              
              if (qualifyingProjects.length > 0) {
                
                // Since we already filtered the DOM, these qualifying projects are from visible projects only
                console.log('Freelancer Bid Writer: Found qualifying project from visible filtered projects:', qualifyingProjects[0].title);
                
                // Mark the project as processed and show notification
                const firstQualifyingProject = qualifyingProjects[0];
                if (firstQualifyingProject.id) {
                  await this.storageManager.addProcessedProjectId(firstQualifyingProject.id);
                }
                
                this.notificationManager.showBrowserNotification(firstQualifyingProject);
                
                // Mark all qualifying projects as processed
                for (const project of qualifyingProjects) {
                  if (project.id) {
                    await this.storageManager.addProcessedProjectId(project.id);
                  }
                }
              } else {
                
                // Mark all new projects as processed even if they don't qualify
                for (const project of newProjects) {
                  if (project.id) {
                    await this.storageManager.addProcessedProjectId(project.id);
                  }
                }
              }
            } else {
            }
            
            // Mark project check as completed successfully
            this.projectCheckCompleted = true;
            this.projectCheckPending = false;
          } else {
            // Debug: log what elements we can find
            const allCards = document.querySelectorAll('fl-project-contest-card, .ProjectCard, .Card');
            if (allCards.length > 0) {
            }
            
            // Mark project check as completed even if no projects found (to avoid repeated attempts)
            this.projectCheckCompleted = true;
            this.projectCheckPending = false;
          }
        }, 500); // Wait 500ms for filters to be applied
        
      } catch (error) {
        console.error('Freelancer Bid Writer: Error in checkProjectsOnPageLoad:', error);
        this.projectCheckPending = false;
      }
    }, 2000); // Wait 2 seconds for page to load
  }

  // Test function to check notification permissions and system
  async checkFreelancerNotificationStatus() {
    
    // Test browser notification
    if (Notification?.permission === 'granted') {
      const testNotification = new Notification('Test Notification', {
        body: 'This is a test of the freelancer notification system',
        silent: false
      });
      setTimeout(() => testNotification.close(), 3000);
    } else {
    }
    
    // Test background notification
    this.notificationManager.sendNotificationToBackground();
    
    return {
      browserNotifications: Notification?.permission === 'granted',
      audioContext: !!this.notificationManager.audioContext,
      preloadedAudio: !!this.notificationManager.preloadedAudio
    };
  }

  // Test function for filters
  testFreelancerFilters() {
    
    // Test filter functionality
    const allProjects = this.clientSideFilter.extractAllProjects();
    
    if (allProjects.length > 0) {
      
      // Test rating extraction on first few projects
      const testProjects = allProjects.slice(0, Math.min(3, allProjects.length));
      
      testProjects.forEach((project, index) => {
        const projectData = this.clientSideFilter.extractProjectDataForFiltering(project);
        
        
        // Test specific rating selectors
        const valueBlock = project.querySelector('.ClientRating .ValueBlock');
        if (valueBlock) {
        } else {
        }
        
        const ariaRating = project.querySelector('fl-rating [aria-label*="Rating"]');
        if (ariaRating) {
        } else {
        }
      });
    }
    
    return {
      filtersActive: this.clientSideFilter.getFilterStats().filtersActive,
      totalProjects: allProjects.length,
      filterUIInjected: this.filterUIInjector.isInjected
    };
  }
  
  // Method to play notification sound (delegated to notification manager)
  playNotificationSound() {
    if (this.notificationManager) {
      this.notificationManager.playNotificationAudio();
    }
  }

  // Method to show project notification (delegated to notification manager)
  showProjectNotification(projects) {
    if (this.notificationManager && projects && projects.length > 0) {
      this.notificationManager.showBrowserNotification(projects[0]);
    }
  }

  // Test function to verify the filter-first notification flow
  testFilteredNotificationFlow() {
    console.log('=== Testing Filter-First Notification Flow ===');
    
    // 1. Check current filter settings
    const filters = this.clientSideFilter.getFilters();
    console.log('Current filters:', filters);
    
    // 2. Get all projects before filtering
    const allProjects = this.clientSideFilter.extractAllProjects();
    console.log(`Total projects found: ${allProjects.length}`);
    
    // 3. Apply filters
    this.clientSideFilter.applyFilters();
    
    // 4. Check which projects are visible after filtering
    const visibleProjects = allProjects.filter(element => element.style.display !== 'none');
    console.log(`Projects visible after filtering: ${visibleProjects.length}`);
    
    // 5. Extract project data from visible projects only
    const visibleProjectData = [];
    for (const element of visibleProjects) {
      const projectData = this.projectExtractor.extractProjectData(element);
      if (projectData) {
        visibleProjectData.push(projectData);
      }
    }
    console.log(`Valid project data extracted from visible projects: ${visibleProjectData.length}`);
    
    // 6. Check criteria on visible projects only
    const qualifyingProjects = this.projectExtractor.checkProjectCriteria(visibleProjectData);
    console.log(`Qualifying projects from visible ones: ${qualifyingProjects.length}`);
    
    if (qualifyingProjects.length > 0) {
      console.log('Would show notification for:', qualifyingProjects[0].title);
      console.log('Project details:', {
        title: qualifyingProjects[0].title,
        timePosted: qualifyingProjects[0].timePosted,
        bidCount: qualifyingProjects[0].bidCount,
        clientRating: qualifyingProjects[0].clientRating
      });
    } else {
      console.log('No qualifying projects found among visible projects');
    }
    
    console.log('=== End Test ===');
    
    return {
      totalProjects: allProjects.length,
      visibleProjects: visibleProjects.length,
      validProjectData: visibleProjectData.length,
      qualifyingProjects: qualifyingProjects.length,
      wouldNotify: qualifyingProjects.length > 0,
      filters: filters
    };
  }
  
  // Helper function to manually apply filters
  applyFiltersNow() {
    this.clientSideFilter.applyFilters();
  }
  
  // Helper function to reset filters
  async resetFiltersNow() {
    await this.clientSideFilter.resetFilters();
  }

  // Test rating extraction specifically
  testRatingExtraction() {
    
    const allProjects = this.clientSideFilter.extractAllProjects();
    
    const ratingResults = [];
    
    allProjects.forEach((project, index) => {
      
      // Test different rating selectors
      const selectors = [
        '.ClientRating .ValueBlock',
        'fl-rating .ValueBlock',
        'fl-rating [aria-label*="Rating"]'
      ];
      
      let ratingFound = false;
      
      selectors.forEach(selector => {
        const element = project.querySelector(selector);
        if (element) {
          if (selector.includes('aria-label')) {
            const ariaLabel = element.getAttribute('aria-label');
            const match = ariaLabel.match(/Rating:\s*(\d+(?:\.\d+)?)\s*out\s*of\s*5/i);
            if (match) {
              ratingFound = true;
            }
          } else {
            const text = element.textContent.trim();
            const match = text.match(/^(\d+(?:\.\d+)?)$/);
            if (match) {
              ratingFound = true;
            }
          }
        } else {
        }
      });
      
      // Test our extraction function
      const projectData = this.clientSideFilter.extractProjectDataForFiltering(project);
      
      ratingResults.push({
        index: index + 1,
        title: projectData.title,
        hasRating: projectData.hasClientRating,
        rating: projectData.clientRating,
        foundBySelectors: ratingFound
      });
    });
    
    const withRatings = ratingResults.filter(r => r.hasRating);
    
    return ratingResults;
  }
}

// Ensure single instance
if (!window.freelancerBidInjector) {
  window.freelancerBidInjector = new FreelancerBidInjector();
  
  // Add global testing functions for notifications
  window.testFreelancerNotification = () => {
    window.freelancerBidInjector.playNotificationSound();
    window.freelancerBidInjector.showProjectNotification([
      { title: 'Test Project 1', timePosted: '1 minute', bidCount: 5 },
      { title: 'Test Project 2', timePosted: '30 seconds', bidCount: 3 }
    ]);
  };
  
  window.checkFreelancerNotificationStatus = () => {
    return window.freelancerBidInjector.checkFreelancerNotificationStatus();
  };

  // Add global testing functions for filters
  window.testFreelancerFilters = () => {
    return window.freelancerBidInjector.testFreelancerFilters();
  };
  
  window.applyFiltersNow = () => {
    window.freelancerBidInjector.applyFiltersNow();
  };
  
  window.resetFiltersNow = () => {
    return window.freelancerBidInjector.resetFiltersNow();
  };

  window.testRatingExtraction = () => {
    return window.freelancerBidInjector.testRatingExtraction();
  };

  window.debugProjectStructure = (maxProjects = 2) => {
    return window.freelancerBidInjector.clientSideFilter.debugProjectStructure(maxProjects);
  };

  window.testKeywordTags = () => {
    if (window.freelancerBidInjector.filterUIInjector.isInjected) {
      return {
        injected: true,
        keywords: window.freelancerBidInjector.filterUIInjector.excludeKeywords,
        tagsContainer: !!window.freelancerBidInjector.filterUIInjector.keywordTagsContainer
      };
    } else {
      return { injected: false };
    }
  };

  // Add test function for filtered notification flow
  window.testFilteredNotificationFlow = () => {
    return window.freelancerBidInjector.testFilteredNotificationFlow();
  };

} else {
  window.freelancerBidInjector.init();
}