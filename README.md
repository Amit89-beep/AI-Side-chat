# AI Side-Chat

A Chrome side panel for asking side questions about an AI chat you are reading, without touching the main thread.

## What it does

When you ask a question in the panel, the extension reads the visible conversation on your active tab (Gemini, ChatGPT or Claude) as **read-only background context**. It sends that context plus your side question to Google's Gemini API and shows the answer in the panel. It never types, clicks or submits anything on the page and never modifies the DOM. Highlighted text on the page is included as a focus hint.

Your side-chat history lives only in the panel (kept in `chrome.storage.session` for the browser session) and is never written into the main chat.

## Get a free Gemini API key

1. Go to https://aistudio.google.com
2. Click **Get API key** and create a key.
3. Copy it.

## Install

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `ai-side-chat` folder.
4. Pin the extension icon, then click it to open the side panel.
5. Open **Settings** in the panel and paste your API key. The model defaults to `gemini-2.5-flash`.

## Supported sites

- gemini.google.com
- chatgpt.com and chat.openai.com
- claude.ai

On other pages, the extension falls back to generic page text if it can access them, or answers with "No page context".

**Selectors can break.** These sites change their markup often. If context stops syncing correctly, edit the selector lists in `strategiesFor()` inside `content.js`. Each site has several fallback strategies, and the first one that returns turns wins.

## Privacy warning

Your conversation text is sent to Google's Gemini API **on every question**. On the free tier, Google may use submitted data to improve its products. Avoid sensitive or confidential content. Your API key is stored in `chrome.storage.local` on your machine.

## Known limits

- Long chats may be virtualized or lazy-loaded, so only what is currently in the DOM is read.
- Context is trimmed to the most recent ~60,000 characters (the panel shows "Recent context only").
- Selection is capped at ~5,000 characters.
- If Google retires a model, change the model name in Settings.

## Troubleshooting

- **"Unsupported page"**: chrome://, the Chrome Web Store, and other browser pages can't be read. You can still ask questions without context.
- **"Not connected"**: the extension has no access to this tab. Use a supported site or click the extension icon on that tab.
- **429 errors**: you hit the free-tier rate limit. Wait a minute and retry.
- **404 errors**: the model name is wrong or retired. Update it in Settings.
- **Empty or partial context**: scroll the chat so messages load, or update the selectors in `content.js`.