// NotificationManager Module - Handles all notification functionality
// This module manages browser notifications, audio alerts, and background communication

class NotificationManager {
  constructor() {
    // Audio context for notifications
    this.audioContext = null;
    this.preloadedAudio = null;
    
    // Initialize audio on first user interaction
    this.initializeAudioOnInteraction();
  }

  initializeAudioOnInteraction() {
    const initAudio = () => {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      } catch (error) {
      }
      // Remove the event listener after first initialization
      document.removeEventListener('click', initAudio, { once: true });
      document.removeEventListener('keydown', initAudio, { once: true });
    };

    // Initialize on first user interaction
    document.addEventListener('click', initAudio, { once: true });
    document.addEventListener('keydown', initAudio, { once: true });
  }

  sendNotificationToBackground() {
    try {
      // Send message to background script to handle notification
      chrome.runtime.sendMessage({
        action: 'playNotification',
        data: {
          title: 'New Qualifying Freelancer Project!',
          message: 'Found a recent project with low bid count on freelancer.in'
        }
      }, (response) => {
        if (chrome.runtime.lastError) {
        } else {
        }
      });
    } catch (error) {
      console.error('Freelancer Bid Writer: Error sending notification to background:', error);
    }
  }

  async showBrowserNotification(projectData = null) {
    try {
      if (!('Notification' in window)) {
        return false;
      }

      // Request permission if not already granted
      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
      }

      if (Notification.permission === 'granted') {
        
        // Prepare notification content
        let title = '?? New Freelancer Project Alert!';
        let body = 'Found a recent project with low bid count. Check freelancer.in now!';
        
        if (projectData) {
          title = `${projectData.title || 'New Project'}`;
          body = `${projectData.timePosted || 'Recently posted'} | ${projectData.bidCount || 0} bids | Client: ${projectData.clientRating || 'N/A'}`;
        }
        
        const notification = new Notification(title, {
          body: body,
          tag: 'freelancer-project-alert-' + Date.now(), // Make unique to avoid blocking
          requireInteraction: false, // Don't require interaction for better UX
          silent: false, // Explicitly allow sound
          vibrate: [200, 100, 200] // Add vibration for mobile
        });
        
        // Play notification audio file
        this.playNotificationAudio();

        // Auto-close after 8 seconds
        setTimeout(() => {
          notification.close();
        }, 8000);

        // Handle click to focus freelancer.in tab
        notification.onclick = () => {
          window.focus();
          notification.close();
        };

        // Handle errors
        notification.onerror = (error) => {
          console.error('Freelancer Bid Writer: Notification error:', error);
        };

        // Handle show event
        notification.onshow = () => {
        };

        return true;
      } else {
        return false;
      }
    } catch (error) {
      console.error('Freelancer Bid Writer: Error showing browser notification:', error);
      return false;
    }
  }

  playNotificationAudio() {
    try {
      const audio = new Audio(chrome.runtime.getURL('notif.mp3'));
      audio.volume = 0.8;
      audio.play().catch(error => {
      });
    } catch (error) {
    }
  }

  async requestNotificationPermission() {
    try {
      if (!('Notification' in window)) {
        return false;
      }

      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
      }

      return Notification.permission === 'granted';
    } catch (error) {
      console.error('Freelancer Bid Writer: Error requesting notification permission:', error);
      return false;
    }
  }

  getNotificationStatus() {
    return {
      supported: 'Notification' in window,
      permission: window.Notification ? Notification.permission : 'unsupported',
      audioContext: !!this.audioContext,
      preloadedAudio: !!this.preloadedAudio
    };
  }
}

// Export for use in content script
window.NotificationManager = NotificationManager;
