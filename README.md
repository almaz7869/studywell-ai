# Studywell

**Studywell** is a browser-based AI study partner. Ask a question, make a plan, or practice a topic one question at a time. It uses Google's Gemini Flash API and can be hosted as a static site on GitHub Pages.

## Try it locally

1. Get a Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Open `index.html` in a modern browser.
3. Paste the key into **Bring your own Gemini key**, then start chatting.

You do not need to install anything or add an API key to the project. Studywell keeps the key in the current browser tab's session storage and sends it directly to Google's Gemini API with each request. Closing the tab clears it. Each person using a public demo needs their own API key and uses their own Gemini API quota. API access and free-tier limits depend on Google's current terms and availability.

## Publish on GitHub Pages

1. Create a public GitHub repository and push the files in this project to its `main` branch.
2. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.
3. Wait for the **Deploy Studywell to GitHub Pages** workflow to finish. The Pages URL appears in the workflow's deployment environment.

The included GitHub Actions workflow publishes the static site whenever you push to `main`.

## How it works

- The frontend is plain HTML, CSS, and JavaScript, so GitHub Pages can serve it directly.
- Replies come from `gemini-3.7-flash` using the Gemini `generateContent` endpoint.
- A short system instruction makes the model act like a clear, supportive study partner.
- The browser keeps conversation context for the current page session. **Save conversation** downloads the transcript as Markdown.

## Privacy and API keys

This is a static demo with no application server. The key is not in the repository or in a URL. It is held in browser session storage on the current origin and sent to Google's API from your browser. Avoid using a key with permissions or billing you do not intend to use. You can clear it with **Clear saved key**; closing the tab clears the session storage.

## Project files

- `index.html` — app structure
- `styles.css` — responsive interface
- `app.js` — chat behavior and Gemini API integration
- `.github/workflows/pages.yml` — GitHub Pages deployment
