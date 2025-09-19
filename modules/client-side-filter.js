// Client-Side Filter Module
// Handles client-side filtering of projects based on custom criteria

class ClientSideFilter {
  constructor(storageManager, projectExtractor) {
    this.storageManager = storageManager;
    this.projectExtractor = projectExtractor;
    
    // Filter state
    this.filters = {
      minRating: false, // Show only projects with clients that have minimum 1 rating
      excludeKeywords: '' // Comma-separated keywords to exclude
    };
    
    // Filtered projects cache
    this.filteredProjects = new Set();
    this.originalProjects = new Map(); // Store original project elements
    this.debugMode = false; // Set to true for detailed logging
    
    // Initialize filters from storage
    this.loadFiltersFromStorage();
  }

  // Load filter preferences from storage
  async loadFiltersFromStorage() {
    try {
      const result = await chrome.storage.local.get(['clientSideFilters']);
      if (result.clientSideFilters) {
        this.filters = { ...this.filters, ...result.clientSideFilters };
      }
    } catch (error) {
      console.error('Freelancer Bid Writer: Error loading filters from storage:', error);
    }
  }

  // Save filter preferences to storage
  async saveFiltersToStorage() {
    try {
      await chrome.storage.local.set({ clientSideFilters: this.filters });
    } catch (error) {
      console.error('Freelancer Bid Writer: Error saving filters to storage:', error);
    }
  }

  // Update filter settings
  async updateFilter(filterType, value) {
    this.filters[filterType] = value;
    await this.saveFiltersToStorage();
    this.applyFilters();
  }

  // Convenience method for updating keyword exclusion
  async updateKeywordExclusion(keywords) {
    await this.updateFilter('excludeKeywords', keywords);
  }

  // Get current filter settings
  getFilters() {
    return { ...this.filters };
  }

  // Extract all project elements from the page
  extractAllProjects() {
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
        break;
      }
    }
    
    return Array.from(projectElements);
  }

  // Extract project data for filtering
  extractProjectDataForFiltering(projectElement) {
    const project = {
      element: projectElement,
      title: '',
      description: '',
      clientRating: null,
      hasClientRating: false
    };

    // Extract title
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
        break;
      }
    }

    // Extract description (look for longer text content)
    const descriptionSelectors = [
      '[class*="project-description"]',
      '[class*="project-details"]',
      '.description',
      'p',
      'div[class*="text"]'
    ];
    
    for (const selector of descriptionSelectors) {
      const elements = projectElement.querySelectorAll(selector);
      for (const element of elements) {
        const text = element.textContent.trim();
        if (text.length > 50 && !text.includes('bid') && !text.includes('hour')) {
          project.description = text;
          break;
        }
      }
      if (project.description) break;
    }

    // Extract client rating information - updated for current freelancer.in structure
    const ratingSelectors = [
      // Primary selector for current freelancer.in structure
      '.ClientRating .ValueBlock',
      'fl-rating .ValueBlock',
      // Try more specific combinations
      'fl-rating.ClientRating .ValueBlock',
      '[class*="ClientRating"] .ValueBlock',
      '[class*="Rating"] .ValueBlock',
      // Alternative selectors
      '.UserAccountDisplayCard-data [class*="star"]',
      '.UserAccountDisplayCard [class*="rating"]', 
      '.EmployerCard [class*="star"]',
      '.ClientCard [class*="rating"]',
      '[class*="star"][class*="rating"]',
      '.rating-stars',
      '[data-testid="client-rating"]'
    ];
    
    // First try direct rating value extraction from ValueBlock
    for (const selector of ratingSelectors) {
      const ratingElement = projectElement.querySelector(selector);
      if (ratingElement) {
        const ratingText = ratingElement.textContent.trim();
        
        // Debug logging (only when debugging is active)
        if (this.debugMode) {
        }
        
        // For ValueBlock elements, expect clean decimal numbers like "5.0"
        if (selector.includes('ValueBlock')) {
          const cleanRating = ratingText.match(/^(\d+(?:\.\d+)?)$/);
          if (cleanRating) {
            const rating = parseFloat(cleanRating[1]);
            if (rating >= 0 && rating <= 5) {
              project.clientRating = rating;
              // Important: 0.0 rating means "no reviews yet", not a real rating
              project.hasClientRating = rating > 0;
              if (this.debugMode) {
              }
              break;
            }
          }
        } else {
          // For other elements, use pattern matching
          const ratingMatch = ratingText.match(/(\d+(?:\.\d+)?)\s*(?:\/5|star|stars?)?/i);
          if (ratingMatch) {
            const rating = parseFloat(ratingMatch[1]);
            project.clientRating = rating;
            // Important: 0.0 rating means "no reviews yet", not a real rating
            project.hasClientRating = rating > 0;
            if (this.debugMode) {
            }
            break;
          }
        }
      }
    }

    // Try extracting from aria-label attribute as fallback
    if (!project.hasClientRating) {
      const ratingContainer = projectElement.querySelector('fl-rating [aria-label*="Rating"]');
      if (ratingContainer) {
        const ariaLabel = ratingContainer.getAttribute('aria-label');
        const ariaMatch = ariaLabel.match(/Rating:\s*(\d+(?:\.\d+)?)\s*out\s*of\s*5/i);
        if (ariaMatch) {
          const rating = parseFloat(ariaMatch[1]);
          project.clientRating = rating;
          // Important: 0.0 rating means "no reviews yet", not a real rating
          project.hasClientRating = rating > 0;
          if (this.debugMode) {
          }
        }
      }
    }

    // Look for any text that indicates client has ratings
    if (!project.hasClientRating) {
      const allText = projectElement.textContent;
      // Look for patterns like "4.8 stars", "5/5", "No reviews yet", etc.
      if (allText.match(/\d+(?:\.\d+)?\s*(?:stars?|\/5|rating)/i)) {
        project.hasClientRating = true;
      } else if (allText.match(/no\s+review|unrated|0\s+review/i)) {
        project.hasClientRating = false;
      }
    }

    return project;
  }

  // Check if project matches filter criteria
  shouldShowProject(project) {
    // Check minimum rating filter
    if (this.filters.minRating && !project.hasClientRating) {
      return false;
    }

    // Check keyword exclusion filter
    if (this.filters.excludeKeywords && this.filters.excludeKeywords.trim()) {
      const keywords = this.filters.excludeKeywords
        .split(',')
        .map(keyword => keyword.trim().toLowerCase())
        .filter(keyword => keyword.length > 0);
      
      const projectText = (project.title + ' ' + project.description).toLowerCase();
      
      for (const keyword of keywords) {
        if (projectText.includes(keyword)) {
          return false; // Exclude this project
        }
      }
    }

    return true; // Show this project
  }

  // Apply filters to all projects on the page
  applyFilters() {
    
    const projectElements = this.extractAllProjects();
    let hiddenCount = 0;
    let totalCount = projectElements.length;

    // Debug: Test rating extraction on first few projects
    if (this.filters.minRating && projectElements.length > 0) {
      const testProjects = projectElements.slice(0, 3);
      
      // Enable debug mode temporarily for detailed logging
      const originalDebugMode = this.debugMode;
      this.debugMode = true;
      
      testProjects.forEach((project, index) => {
        const projectData = this.extractProjectDataForFiltering(project);

        // Test individual selectors
        const valueBlock = project.querySelector('.ClientRating .ValueBlock');
        const ariaRating = project.querySelector('fl-rating [aria-label*="Rating"]');
      });
      
      // Restore original debug mode
      this.debugMode = originalDebugMode;
    }

    for (const projectElement of projectElements) {
      const project = this.extractProjectDataForFiltering(projectElement);
      const shouldShow = this.shouldShowProject(project);

      if (shouldShow) {
        // Show project
        projectElement.style.display = '';
        projectElement.style.opacity = '';
        this.filteredProjects.delete(projectElement);
      } else {
        // Hide project
        projectElement.style.display = 'none';
        this.filteredProjects.add(projectElement);
        hiddenCount++;
      }
    }

    
    // Update filter status indicator
    this.updateFilterStatusIndicator(hiddenCount, totalCount);
  }

  // Update filter status indicator in the UI
  updateFilterStatusIndicator(hiddenCount, totalCount) {
    let indicator = document.querySelector('.freelancer-filter-status');
    
    if (hiddenCount > 0) {
      if (!indicator) {
        indicator = document.createElement('div');
        indicator.className = 'freelancer-filter-status';
        
        // Try to insert near the results header
        const headerLocations = [
          document.querySelector('.SearchResultsHeader'),
          document.querySelector('[class*="SearchResults"]'),
          document.querySelector('main'),
          document.body
        ].filter(Boolean);
        
        if (headerLocations.length > 0) {
          headerLocations[0].insertAdjacentElement('afterbegin', indicator);
        }
      }
      
      indicator.textContent = `${hiddenCount} project${hiddenCount !== 1 ? 's' : ''} hidden by custom filters`;
      indicator.style.cssText = `
        background: #e3f2fd;
        border: 1px solid #2196f3;
        border-radius: 4px;
        padding: 8px 12px;
        margin: 8px 0;
        font-size: 12px;
        color: #1976d2;
        text-align: center;
        z-index: 1000;
        position: relative;
      `;
    } else {
      if (indicator) {
        indicator.remove();
      }
    }
  }

  // Reset all filters
  async resetFilters() {
    this.filters = {
      minRating: false,
      excludeKeywords: ''
    };
    await this.saveFiltersToStorage();
    this.showAllProjects();
  }

  // Show all projects (remove filtering)
  showAllProjects() {
    const projectElements = this.extractAllProjects();
    
    for (const projectElement of projectElements) {
      projectElement.style.display = '';
      projectElement.style.opacity = '';
    }
    
    this.filteredProjects.clear();
    this.updateFilterStatusIndicator(0, projectElements.length);
  }

  // Get filter statistics
  getFilterStats() {
    const projectElements = this.extractAllProjects();
    const totalProjects = projectElements.length;
    const hiddenProjects = this.filteredProjects.size;
    const visibleProjects = totalProjects - hiddenProjects;
    
    return {
      total: totalProjects,
      visible: visibleProjects,
      hidden: hiddenProjects,
      filtersActive: this.filters.minRating || (this.filters.excludeKeywords && this.filters.excludeKeywords.trim())
    };
  }

  // Debug function to inspect project structure
  debugProjectStructure(maxProjects = 2) {
    const projects = this.extractAllProjects();
    
    projects.slice(0, maxProjects).forEach((project, index) => {
      
      // Log the outer HTML (first 1000 chars to avoid console spam)
      const html = project.outerHTML;
      
      // Test all possible rating-related selectors
      const testSelectors = [
        'fl-rating',
        '.ClientRating',
        '.ValueBlock',
        '[aria-label*="Rating"]',
        '[class*="rating"]',
        '[class*="Rating"]',
        '[class*="star"]',
        '[class*="review"]'
      ];
      
      testSelectors.forEach(selector => {
        const elements = project.querySelectorAll(selector);
        if (elements.length > 0) {
          elements.forEach((el, i) => {
          });
        }
      });
    });
  }

  // Cleanup
  cleanup() {
    this.showAllProjects();
    
    // Remove status indicator
    const indicator = document.querySelector('.freelancer-filter-status');
    if (indicator) {
      indicator.remove();
    }
  }
}

// Export for use in other modules
window.ClientSideFilter = ClientSideFilter;
