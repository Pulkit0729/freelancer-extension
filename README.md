# Freelancer Bid Writer Chrome Extension

A powerful Chrome extension that automatically generates professional project proposals for freelancer.in using AI technology powered by OpenRouter API.

## Features

- ?? **AI-Powered Bid Generation**: Uses advanced AI models to create compelling, personalized proposals
- ?? **Smart Project Analysis**: Automatically extracts project details, budget, skills, and timeline
- ?? **One-Click Generation**: Simple "Write AI Bid" button integrated into freelancer.in
- ?? **Auto Refresh Projects**: Polling feature that automatically refreshes the projects listing page every 5 seconds with intelligent placement next to page headings
- ? **Fast & Reliable**: Modern architecture with error handling and loading states
- ?? **Secure**: API keys stored locally and encrypted
- ?? **Responsive Design**: Works on desktop and mobile browsers

## Installation

1. **Download the Extension**
   - Clone or download this repository
   - Extract the files to a folder on your computer

2. **Enable Developer Mode in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" in the top right corner

3. **Load the Extension**
   - Click "Load unpacked"
   - Select the extension folder containing the `manifest.json` file

4. **Configure API Key**
   - Click the extension icon in your browser toolbar
   - Enter your OpenRouter API key (get one at https://openrouter.ai/keys)
   - Click "Save Configuration"

## How to Use

1. **Set Up Your API Key**
   - Get an OpenRouter API key from https://openrouter.ai/keys
   - Click the extension icon and enter your API key
   - The key will be securely stored for future use

2. **Generate Bids**
   - Visit any project page on freelancer.in
   - Look for the "Write AI Bid" button near the proposal textarea
   - Click the button to automatically generate a professional bid
   - The AI will analyze the project details and create a tailored proposal

3. **Auto Refresh Projects (New!)**
   - Go to the projects listing page (freelancer.in/search/projects)
   - Look for the "Auto Refresh" button next to the "Top results" heading
   - Click to start automatic page refresh every 5 seconds
   - Click "Stop Refresh" to disable the feature
   - Perfect for staying updated with new project postings

4. **Customize if Needed**
   - Review the generated bid and make any personal adjustments
   - Submit your proposal as usual

## API Models Used

The extension uses high-quality AI models through OpenRouter:
- **Default**: Anthropic Claude 3 Haiku (fast and cost-effective)
- **Features**: Professional writing, context understanding, personalization

## Security & Privacy

- ? API keys are stored locally in Chrome's secure storage
- ? No data is sent to third-party servers except OpenRouter
- ? Project information is only used for bid generation
- ? No personal information is collected or stored

## Troubleshooting

### Extension Not Working
- Make sure you're on a freelancer.in project page
- Check that your API key is correctly configured
- Refresh the page if the button doesn't appear

### API Errors
- Verify your OpenRouter API key is valid
- Check your account balance on OpenRouter
- Ensure you have internet connectivity

### Button Not Appearing
- Wait a few seconds for the page to fully load
- Look for any textarea or bid form on the page
- Try refreshing the page

## Technical Details

### Architecture
- **Manifest V3**: Latest Chrome extension standard
- **Service Worker**: Background script for API calls
- **Content Script**: Injects UI elements into freelancer.in
- **Popup Interface**: Configuration and settings

### Files Structure
```
extension/
??? manifest.json          # Extension configuration
??? background.js          # Service worker for API calls
??? content.js            # Content script for UI injection
??? popup.html            # Configuration interface
??? popup.js              # Popup functionality
??? styles.css            # Extension styling
??? README.md             # This file
```

### Permissions
- `activeTab`: Access to current tab content
- `storage`: Store API key securely
- `scripting`: Inject scripts into web pages
- `host_permissions`: Access to freelancer.in and OpenRouter API

## Development

### Local Development
1. Make changes to the extension files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes on freelancer.in

### Contributing
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Cost Information

- OpenRouter API costs vary by model and usage
- Claude 3 Haiku: ~$0.25 per 1M input tokens
- Typical bid generation: ~500 tokens = $0.0001-0.0005 per bid
- Very cost-effective for regular use

## Limitations

- Requires OpenRouter API key (paid service)
- Only works on freelancer.in project pages
- Requires internet connection for bid generation
- AI-generated content should be reviewed and personalized

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Verify your setup follows the installation guide
3. Check Chrome's extension error logs
4. Ensure your OpenRouter API key is working

## Version History

### v1.0.0
- Initial release
- AI bid generation using OpenRouter API
- Chrome Extension Manifest V3
- Secure API key storage
- Responsive design
- Error handling and loading states

## License

This project is open source. Please check the LICENSE file for details.

---

**Disclaimer**: This extension is not affiliated with freelancer.in. Use responsibly and always review AI-generated content before submitting proposals.