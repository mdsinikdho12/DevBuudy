# DevBuddy

A compact Chrome popup for AI links, saved pages, folders, and developer tools.

## Install

1. Open `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose this folder.
3. Click the toolbar icon to open the compact popup. `Ctrl+Shift+Y` (`Command+Shift+Y` on macOS) opens the same popup. Chrome shortcuts can be changed at `chrome://extensions/shortcuts`.

If DevBuddy is already loaded, click **Reload** on its `chrome://extensions` card after updating these files, then refresh open web pages to update the save control. The old side panel error may remain in Chrome's error history until cleared.

## Use

- Search tools and saved pages from the top field. Press `Ctrl+K` or `Command+K` for the command palette, then use arrow keys and Enter. Escape returns from a tool to the home view.
- Press `Alt+1` to `Alt+6` (`Option+1` to `Option+6` on macOS) to open the six most used tools. Their order updates as you use them.
- Open ChatGPT, Gemini, Claude, DeepSeek, and Grok, or add your own AI links.
- On HTTP(S) pages, the small glass control at the bottom right saves the page. It changes to “Saved” and lets you choose or create a folder. After eight seconds it shrinks to a Saved chip; click the chip to reopen folder choices, or close it with the X. The toolbar popup also saves the current tab.
- Search saved pages and organize them in folders. Folder deletion moves pages to Unfiled. Deleting a page, folder, or custom AI link in the popup offers Undo.
- Use JSON, Base64, JWT, regex, password, timestamp, CSS units, color, API, page storage, URL encoding, and SHA-256 tools.
- Page audit checks the current web page's title, description, canonical URL, language, viewport, headings, missing image alt attributes, and unnamed buttons. Contrast checker previews two colors and reports WCAG text contrast ratios. The link icon beside Saved pages copies the current page as a Markdown link; the command palette offers the same action.

Existing `sites`, `folders`, and `customAi` data remains in Chrome local extension storage. Tool usage counts use a separate `toolUsage` key. API requests go to the URL entered by the user. JWT decoding displays token content without verifying its signature.

The AI brand SVGs come from [Lobe Icons](https://github.com/lobehub/lobe-icons); its license is in `popup/icons/LICENSE`. The page save control uses a local CSS glass effect. The compact popup does not load the previous WebGL glass assets.
