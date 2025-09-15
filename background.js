// Background service worker for Freelancer Bid Writer extension
class BidWriterAPI {
  constructor() {
    this.baseURL = 'https://openrouter.ai/api/v1';
    this.defaultModel = 'openai/gpt-4.1-mini';
  }

  async getAPIKey() {
    const result = await chrome.storage.sync.get(['openrouterApiKey']);
    return result.openrouterApiKey;
  }

  async generateBid(projectDescription, budget, skills, timeframe) {
    const apiKey = await this.getAPIKey();
    if (!apiKey) {
      throw new Error('OpenRouter API key not configured');
    }

    const prompt = this.buildPrompt(projectDescription, budget, skills, timeframe);

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          // 'HTTP-Referer': chrome.runtime.getURL(''),
          'X-Title': 'Freelancer Bid Writer'
        },
        body: JSON.stringify({
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are a professional freelancer writing compelling project proposals. Write personalized, professional bids that demonstrate expertise and value.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          provider: {
            'order': [
                'groq',
                'openai'
            ]
        },
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`API request failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('API response data:', data);
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('Invalid API response format');
      }
      
      const rawContent = data.choices[0].message.content;
      console.log('Raw content:', rawContent);
      
      // Parse the JSON response to extract the bid
      try {
        const parsedResponse = JSON.parse(rawContent);
        return parsedResponse.bid || rawContent; // Fallback to raw content if bid field is missing
      } catch (parseError) {
        // If JSON parsing fails, return the raw content as fallback
        console.warn('Failed to parse JSON response, using raw content:', parseError);
        return rawContent;
      }
    } catch (error) {
      console.error('Error generating bid:', error);
      throw error;
    }
  }

  buildPrompt(description, budget, skills, timeframe) {
    return `Write a professional freelancer bid proposal for the following project:

PROJECT DESCRIPTION:
${description}

Please write a compelling proposal that:
1. Shows understanding of the project requirements
2. Highlights relevant experience and skills
3. Provides a clear approach or methodology
4. Mentions deliverables and timeline
5. Demonstrates professionalism and enthusiasm
6. Keeps it concise (under 150 words)
7. Dont include salutation or closing remarks.

Write the proposal in first person and make it sound natural and professional.

Provide response in the following JSON format:
{
  "bid": "Your bid proposal here"
  }

`;
  }
}

const bidWriter = new BidWriterAPI();

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateBid') {
    bidWriter.generateBid(
      request.projectDescription,
      request.budget,
      request.skills,
      request.timeframe
    )
    .then(bid => {
      sendResponse({ success: true, bid });
    })
    .catch(error => {
      sendResponse({ success: false, error: error.message });
    });
    
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'saveApiKey') {
    chrome.storage.sync.set({ openrouterApiKey: request.apiKey })
      .then(() => {
        sendResponse({ success: true });
      })
      .catch(error => {
        sendResponse({ success: false, error: error.message });
      });
    
    return true;
  }

  // Handle notification requests from content script
  if (request.action === 'playNotification') {
    console.log('Freelancer Bid Writer Background: Received notification request');
    
    // Create browser notification from background script
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI0ZGNjcwMCI+PHBhdGggZD0iTTEyIDIyYzEuMSAwIDItLjkgMi0yaC00YzAgMS4xLjkgMiAyIDJ6bTYtNnYtNWMwLTMuMDctMS42NC01LjY0LTQuNS02LjMyVjRjMC0uODMtLjY3LTEuNS0xLjUtMS41cy0xLjUuNjctMS41IDEuNXYuNjhDNy42MyA1LjM2IDYgNy45MiA2IDExdjVsLTIgMnYxaDE2di0xbC0yLTJ6Ii8+PC9zdmc+',
      title: request.data.title || 'Freelancer Project Alert',
      message: request.data.message || 'New qualifying project found!',
      priority: 2, // High priority
      requireInteraction: true
    }, (notificationId) => {
      if (chrome.runtime.lastError) {
        console.error('Freelancer Bid Writer Background: Error creating notification:', chrome.runtime.lastError);
        sendResponse({ success: false, error: chrome.runtime.lastError.message });
      } else {
        console.log('Freelancer Bid Writer Background: Notification created:', notificationId);
        sendResponse({ success: true, notificationId });
      }
    });

    return true; // Keep message channel open for async response
  }
});

// Installation handler
chrome.runtime.onInstalled.addListener(() => {
  console.log('Freelancer Bid Writer extension installed');
});