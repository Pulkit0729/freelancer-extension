// Project Extractor Module
// Handles project data extraction and analysis

class ProjectExtractor {
  constructor() {
    // No initialization needed
  }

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
        break;
      }
    }
    
    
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
        id: '',
        title: '',
        timePosted: '',
        bidCount: 0,
        clientRating: '',
        element: projectElement
      };

      // Extract project ID - look for project URLs or IDs
      const idExtractionMethods = [
        // Method 1: From href attribute of links within the element
        () => {
          const linkElement = projectElement.querySelector('a[href*="/projects/"]') || 
                             projectElement.closest('a[href*="/projects/"]') ||
                             projectElement;
          if (linkElement && linkElement.href) {
            const urlMatch = linkElement.href.match(/\/projects\/[^\/]*\/(\d+)/);
            if (urlMatch) return urlMatch[1];
            
            // Try different URL patterns
            const urlMatch2 = linkElement.href.match(/\/projects\/(\d+)/);
            if (urlMatch2) return urlMatch2[1];
          }
          return null;
        },
        
        // Method 2: From data attributes
        () => {
          const dataId = projectElement.getAttribute('data-project-id') ||
                        projectElement.getAttribute('data-id') ||
                        projectElement.getAttribute('id');
          if (dataId) return dataId;
          return null;
        },
        
        // Method 3: From any href in child elements
        () => {
          const allLinks = projectElement.querySelectorAll('a[href]');
          for (const link of allLinks) {
            const urlMatch = link.href.match(/\/projects\/[^\/]*\/(\d+)/);
            if (urlMatch) return urlMatch[1];
          }
          return null;
        },
        
        // Method 4: Generate ID from title (fallback)
        () => {
          const titleElement = projectElement.querySelector('fl-heading h2, h2[data-weight="bold"], .Title-text h2, h2');
          if (titleElement) {
            const title = titleElement.textContent.trim();
            // Create a simple hash of the title as fallback ID
            let hash = 0;
            for (let i = 0; i < title.length; i++) {
              const char = title.charCodeAt(i);
              hash = ((hash << 5) - hash) + char;
              hash = hash & hash; // Convert to 32-bit integer
            }
            return 'hash_' + Math.abs(hash).toString();
          }
          return null;
        }
      ];

      // Try each method until we get an ID
      for (const method of idExtractionMethods) {
        const id = method();
        if (id) {
          project.id = id;
          break;
        }
      }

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
          if (bidText.includes('bid')) {
            const bidMatch = bidText.match(/(\d+)\s*bid/);
            if (bidMatch) {
              project.bidCount = parseInt(bidMatch[1]);
              break;
            }
          }
        }
      }

      // Extract client rating - updated for current freelancer.in structure
      const ratingSelectors = [
        // Primary selector for current freelancer.in structure
        '.ClientRating .ValueBlock',
        'fl-rating .ValueBlock',
        // Alternative selectors
        '.UserAccountDisplayCard-data [class*="star"]',
        '.UserAccountDisplayCard [class*="rating"]', 
        '.EmployerCard [class*="star"]',
        '.ClientCard [class*="rating"]',
        '[class*="star"][class*="rating"]',
        '.rating-stars',
        '[data-testid="client-rating"]',
        // Additional selectors for better rating detection
        '[class*="Rating"]',
        '[class*="review"]',
        '.ClientInfo [class*="star"]',
        '.UserInfo [class*="rating"]'
      ];
      
      // First try direct rating value extraction from ValueBlock
      for (const selector of ratingSelectors) {
        const ratingElement = projectElement.querySelector(selector);
        if (ratingElement) {
          const ratingText = ratingElement.textContent.trim();
          
          // For ValueBlock elements, expect clean decimal numbers like "5.0"
          if (selector.includes('ValueBlock')) {
            const cleanRating = ratingText.match(/^(\d+(?:\.\d+)?)$/);
            if (cleanRating) {
              const rating = parseFloat(cleanRating[1]);
              if (rating >= 0 && rating <= 5) {
                project.clientRating = rating + '/5';
                break;
              }
            }
          } else {
            // For other elements, use pattern matching
            const ratingMatch = ratingText.match(/(\d+(?:\.\d+)?)\s*\/?\s*(?:5|star|stars?)?/i);
            if (ratingMatch) {
              project.clientRating = ratingMatch[1] + '/5';
              break;
            }
          }
        }
      }

      // Try extracting from aria-label attribute as fallback
      if (!project.clientRating) {
        const ratingContainer = projectElement.querySelector('fl-rating [aria-label*="Rating"]');
        if (ratingContainer) {
          const ariaLabel = ratingContainer.getAttribute('aria-label');
          const ariaMatch = ariaLabel.match(/Rating:\s*(\d+(?:\.\d+)?)\s*out\s*of\s*5/i);
          if (ariaMatch) {
            project.clientRating = ariaMatch[1] + '/5';
          }
        }
      }

      // Enhanced rating detection - look for any text patterns indicating ratings
      if (!project.clientRating) {
        const allText = projectElement.textContent;
        
        // Look for patterns like "4.8 stars", "5/5", "4.2 rating", etc.
        const ratingPatterns = [
          /(\d+(?:\.\d+)?)\s*(?:stars?|\/5)/i,
          /(\d+(?:\.\d+)?)\s*rating/i,
          /rated\s*(\d+(?:\.\d+)?)/i,
          /(\d+(?:\.\d+)?)\s*out\s*of\s*5/i
        ];
        
        for (const pattern of ratingPatterns) {
          const match = allText.match(pattern);
          if (match) {
            project.clientRating = match[1] + '/5';
            break;
          }
        }
        
        // Check for "no reviews" or similar indicators
        if (!project.clientRating) {
          if (allText.match(/no\s+review|unrated|0\s+review|no\s+rating/i)) {
            project.clientRating = 'No reviews';
          } else {
            project.clientRating = 'N/A';
          }
        }
      }

      // Extract additional project metadata for filtering
      project.hasClientRating = project.clientRating && 
                               !project.clientRating.includes('N/A') && 
                               !project.clientRating.includes('No reviews');
      
      // Extract full project text for keyword filtering
      project.fullText = projectElement.textContent.toLowerCase();
      
      // Extract skills/tags for additional filtering
      project.skills = [];
      const skillElements = projectElement.querySelectorAll(
        '.Tag, .tag, .skill, .badge, [class*="skill"], [class*="tag"]'
      );
      for (const skillElement of skillElements) {
        const skill = skillElement.textContent.trim();
        if (skill && skill.length < 50 && !skill.includes('$')) {
          project.skills.push(skill.toLowerCase());
        }
      }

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
    
    
    // Check for seconds
    if (lowerTime.includes('second')) {
      return true; // Any seconds count as recent
    }
    
    // Check for minutes
    if (lowerTime.includes('minute')) {
      const minuteMatch = lowerTime.match(/(\d+)\s*minute/);
      if (minuteMatch) {
        const minutes = parseInt(minuteMatch[1]);
        const isRecent = minutes <= 10;
        return isRecent; // 2 minutes or less
      }
      // If we can't parse the number but it says "minute", assume it's 1 minute
      return true;
    }
    
    // Check for "just now", "now", etc.
    if (lowerTime.includes('just now') || lowerTime.includes('now')) {
      return true;
    }
    
    // If it mentions hours, days, weeks, etc., it's not recent
    if (lowerTime.includes('hour') || lowerTime.includes('day') || 
        lowerTime.includes('week') || lowerTime.includes('month')) {
      return false;
    }
    
    return false;
  }

  checkProjectCriteria(projects) {
    const qualifyingProjects = [];
    
    for (const project of projects) {
      const isRecent = this.isProjectRecent(project.timePosted);
      const hasLowBids = project.bidCount <= 20;

      if (isRecent && hasLowBids) {
        qualifyingProjects.push(project);
      }
    }
    
    return qualifyingProjects;
  }
}

// Export for use in content script
window.ProjectExtractor = ProjectExtractor;
