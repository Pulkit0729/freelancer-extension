// Filter UI Injector Module
// Handles injection of custom filter UI elements into the Freelancer.in sidebar

class FilterUIInjector {
  constructor(clientSideFilter) {
    this.clientSideFilter = clientSideFilter;
    this.isInjected = false;
    this.retryCount = 0;
    this.maxRetries = 10;
    
    // UI element references
    this.filterContainer = null;
    this.minRatingCheckbox = null;
    this.excludeKeywordsInput = null;
    this.keywordTagsContainer = null;
    this.excludeKeywords = []; // Array to store keyword tags
  }

  // Main injection method
  attemptInjection() {
    if (this.isInjected) return;
    
    // Only inject on project search pages
    if (!this.isProjectSearchPage()) {
      return;
    }
    
    const filterSidebar = this.findFilterSidebar();
    console.log('FilterUIInjector: Found sidebar:', filterSidebar);
    
    if (!filterSidebar) {
      this.retryCount++;
      if (this.retryCount < this.maxRetries) {
        setTimeout(() => this.attemptInjection(), 2000);
      }
      return;
    }

    // Check if already injected
    if (document.querySelector('.freelancer-custom-filters')) {
      this.isInjected = true;
      return;
    }

    this.injectCustomFilters(filterSidebar);
  }

  // Check if current page is a project search page
  isProjectSearchPage() {
    const url = window.location.href;
    return url.includes('freelancer.in') && 
           (url.includes('/projects') || 
            url.includes('/search/projects') || 
            url.includes('/project'));
  }

  // Find the filter sidebar
  findFilterSidebar() {
    const selectors = [
      '[data-testid="search-sidebar"]',
      '.SearchResultsPage-sidebar',
      '.PageContent .Sidebar',
      '.project-search-sidebar',
      '.sidebar',
      '[class*="FiltersContainer"]',
      '[class*="Sidebar"]'
    ];
    
    for (const selector of selectors) {
      const sidebar = document.querySelector(selector);
      if (sidebar) {
        return sidebar;
      }
    }
    
    return null;
  }

  // Main injection method for custom filters
  injectCustomFilters(sidebar) {
    this.filterContainer = document.createElement('div');
    this.filterContainer.className = 'freelancer-custom-filters';
    
    const customFiltersSection = this.createCustomFiltersSection();
    this.filterContainer.appendChild(customFiltersSection);
    
    // Insert before the last element (usually the "See results" button footer)
    const lastChild = sidebar.lastElementChild;
    if (lastChild) {
      sidebar.insertBefore(this.filterContainer, lastChild);
    } else {
      sidebar.appendChild(this.filterContainer);
    }
    
    // Load current filter values
    this.loadCurrentFilterValues();
    
    this.isInjected = true;
  }

  // Create the custom filters section
  createCustomFiltersSection() {
    const section = document.createElement('div');
    section.className = 'freelancer-custom-filter-section';
    section.setAttribute('data-margin-bottom', 'mid');
    
    // Section header
    const header = this.createSectionHeader();
    section.appendChild(header);
    
    // Minimum rating filter
    const minRatingFilter = this.createMinRatingFilter();
    section.appendChild(minRatingFilter);
    
    // Keyword exclusion filter
    const keywordFilter = this.createKeywordExclusionFilter();
    section.appendChild(keywordFilter);
    
    return section;
  }

  // Create section header
  createSectionHeader() {
    const header = document.createElement('div');
    header.className = 'FilterLabel';
    header.setAttribute('data-margin-bottom', 'small');
    
    header.innerHTML = `
      <p class="text-small font-medium text-foreground">Custom Filters</p>
      <button type="button" class="freelancer-clear-custom-filters text-xsmall">
        Clear all
      </button>
    `;
    
    // Add clear functionality
    const clearButton = header.querySelector('.freelancer-clear-custom-filters');
    clearButton.addEventListener('click', () => {
      this.clearAllFilters();
    });
    
    return header;
  }

  // Create minimum rating filter
  createMinRatingFilter() {
    const container = document.createElement('div');
    container.setAttribute('data-margin-bottom', 'small');
    
    const checkboxId = 'freelancer-min-rating-' + Date.now();
    
    container.innerHTML = `
      <div class="CheckboxContainer" data-size="small" data-color="secondary">
        <input type="checkbox" class="CheckboxInput freelancer-min-rating-checkbox" 
               id="${checkboxId}" data-color="secondary" aria-invalid="false">
        <label class="CheckboxLabel" for="${checkboxId}" data-size="small" 
               data-color="secondary" tabindex="0">
          <span class="CheckboxEffect" data-color="secondary"></span>
          Show only clients with ratings
        </label>
      </div>
    `;
    
    // Store reference and add event listener
    this.minRatingCheckbox = container.querySelector('.freelancer-min-rating-checkbox');
    this.minRatingCheckbox.addEventListener('change', (e) => {
      this.handleMinRatingChange(e.target.checked);
    });
    
    return container;
  }

  // Create keyword exclusion filter with tag system
  createKeywordExclusionFilter() {
    const container = document.createElement('div');
    container.setAttribute('data-margin-bottom', 'small');
    
    const inputId = 'freelancer-exclude-keywords-' + Date.now();
    
    container.innerHTML = `
      <div class="FilterLabel" data-margin-bottom="xxxsmall">
        <label for="${inputId}" class="text-xsmall font-medium text-foreground">
          Exclude keywords (press Enter to add)
        </label>
      </div>
      <div class="InputInner" data-type="text" data-align="left">
        <div class="InputContainer" data-size="small" data-expanded="false" 
             data-hide-icon="false" data-transparent-background="false" 
             data-margin-bottom="none">
          <div class="NativeElementContainer" data-transparent-background="false">
            <input type="text" class="NativeElement freelancer-exclude-keywords-input" 
                   id="${inputId}" placeholder="e.g. logo, wordpress, data entry"
                   data-align="light" data-text-color="default" data-size="small"
                   data-borderless="false" data-borderlessmobile="false"
                   style="width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
          </div>
        </div>
      </div>
      <div class="freelancer-keyword-tags" style="margin-top: 8px; display: flex; flex-wrap: wrap; gap: 6px;"></div>
    `;
    
    // Store references
    this.excludeKeywordsInput = container.querySelector('.freelancer-exclude-keywords-input');
    this.keywordTagsContainer = container.querySelector('.freelancer-keyword-tags');
    this.excludeKeywords = []; // Array to store all keywords
    
    // Add event listeners
    this.excludeKeywordsInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.addKeywordTag();
      }
    });
    
    this.excludeKeywordsInput.addEventListener('blur', () => {
      // Also add tag when user clicks away from input
      if (this.excludeKeywordsInput.value.trim()) {
        this.addKeywordTag();
      }
    });

    return container;
  }

  // Add a keyword tag
  addKeywordTag() {
    const keyword = this.excludeKeywordsInput.value.trim().toLowerCase();
    
    if (!keyword) return;
    
    // Check if keyword already exists
    if (this.excludeKeywords.includes(keyword)) {
      this.excludeKeywordsInput.value = '';
      return;
    }
    
    // Add to keywords array
    this.excludeKeywords.push(keyword);
    
    // Create tag element
    const tag = document.createElement('div');
    tag.className = 'freelancer-keyword-tag';
    tag.setAttribute('data-keyword', keyword);
    tag.innerHTML = `
      <span class="keyword-text">${keyword}</span>
      <button class="keyword-remove" type="button" aria-label="Remove ${keyword}">x</button>
    `;
    
    // Add remove functionality
    const removeBtn = tag.querySelector('.keyword-remove');
    removeBtn.addEventListener('click', () => {
      this.removeKeywordTag(keyword);
    });
    
    // Add tag to container
    this.keywordTagsContainer.appendChild(tag);
    
    // Clear input
    this.excludeKeywordsInput.value = '';
    
    // Update filter
    this.handleKeywordExclusionChange();
  }

  // Remove a keyword tag
  removeKeywordTag(keyword) {
    // Remove from array
    this.excludeKeywords = this.excludeKeywords.filter(k => k !== keyword);
    
    // Remove tag element
    const tagElement = this.keywordTagsContainer.querySelector(`[data-keyword="${keyword}"]`);
    if (tagElement) {
      tagElement.remove();
    }
    
    // Update filter
    this.handleKeywordExclusionChange();
  }

  // Handle keyword exclusion change (now works with tags)
  handleKeywordExclusionChange() {
    const keywordsString = this.excludeKeywords.join(',');
    this.clientSideFilter.updateKeywordExclusion(keywordsString);
  }

  // Handle minimum rating filter change
  async handleMinRatingChange(checked) {
    await this.clientSideFilter.updateFilter('minRating', checked);
  }

  // Load current filter values into UI
  loadCurrentFilterValues() {
    const filters = this.clientSideFilter.getFilters();
    
    if (this.minRatingCheckbox) {
      this.minRatingCheckbox.checked = filters.minRating;
    }
    
    // Load existing keywords as tags
    if (filters.excludeKeywords && filters.excludeKeywords.trim()) {
      const keywords = filters.excludeKeywords.split(',')
        .map(k => k.trim().toLowerCase())
        .filter(k => k.length > 0);
      
      this.excludeKeywords = keywords;
      this.renderExistingTags();
    }
  }

  // Render existing keyword tags (for loading saved filters)
  renderExistingTags() {
    if (!this.keywordTagsContainer) return;
    
    this.keywordTagsContainer.innerHTML = '';
    
    this.excludeKeywords.forEach(keyword => {
      const tag = document.createElement('div');
      tag.className = 'freelancer-keyword-tag';
      tag.setAttribute('data-keyword', keyword);
      tag.innerHTML = `
        <span class="keyword-text">${keyword}</span>
        <button class="keyword-remove" type="button" aria-label="Remove ${keyword}">x</button>
      `;
      
      // Add remove functionality
      const removeBtn = tag.querySelector('.keyword-remove');
      removeBtn.addEventListener('click', () => {
        this.removeKeywordTag(keyword);
      });
      
      this.keywordTagsContainer.appendChild(tag);
    });
  }

  // Clear all custom filters
  async clearAllFilters() {
    
    // Reset UI
    if (this.minRatingCheckbox) {
      this.minRatingCheckbox.checked = false;
    }
    
    // Clear keyword tags
    this.excludeKeywords = [];
    if (this.keywordTagsContainer) {
      this.keywordTagsContainer.innerHTML = '';
    }
    if (this.excludeKeywordsInput) {
      this.excludeKeywordsInput.value = '';
    }
    
    // Reset filters
    await this.clientSideFilter.resetFilters();
  }

  // Update filter stats display
  updateFilterStats() {
    const stats = this.clientSideFilter.getFilterStats();
    
    // Update section header with stats if filters are active
    if (stats.filtersActive && stats.hidden > 0) {
      const header = this.filterContainer.querySelector('.FilterLabel p');
      if (header) {
        header.textContent = `Custom Filters (${stats.hidden} hidden)`;
      }
    } else {
      const header = this.filterContainer.querySelector('.FilterLabel p');
      if (header) {
        header.textContent = 'Custom Filters';
      }
    }
  }

  // Reset injection state
  resetState() {
    this.isInjected = false;
    this.retryCount = 0;
    this.filterContainer = null;
    this.minRatingCheckbox = null;
    this.excludeKeywordsInput = null;
    this.keywordTagsContainer = null;
    this.excludeKeywords = []; // Reset keyword tags
  }

  // Remove injected UI
  removeInjectedUI() {
    const existingFilters = document.querySelectorAll('.freelancer-custom-filters');
    existingFilters.forEach(el => el.remove());
    this.resetState();
  }

  // Cleanup
  cleanup() {
    this.removeInjectedUI();
  }
}

// Export for use in other modules
window.FilterUIInjector = FilterUIInjector;
