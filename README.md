# DevBuddy

A compact, keyboard-first Chrome extension for everyday development work. Keep AI assistants, quick tools, and saved reference pages one click away without leaving the current tab.

## Features

- **Developer tools:** JSON formatter, Base64 encoder/decoder, JWT decoder, regex tester, password generator, timestamp converter, CSS unit converter, color picker, API request, page storage viewer, URL encoder/decoder, SHA-256 hash, page audit, and contrast checker.
- **Saved pages:** Save the current HTTP(S) page from a small glass control at the bottom right, choose or create a folder, and find it later in the popup. The control changes to **Saved** after saving and can be dismissed.
- **AI shortcuts:** ChatGPT, Gemini, Claude, DeepSeek, and Grok are included. Add your own links in the popup.
- **Fast navigation:** Search tools and saved pages, use the command palette, and open your six most used tools with number shortcuts.
- **Useful page actions:** Copy the current tab as a Markdown link and run a quick page audit for metadata, headings, missing image alt attributes, and unnamed buttons.
- **Native-feeling UI:** Compact popup, light and dark themes, accessible focus states, reduced-motion support, and a custom extension icon.

## Install from source

No build step or runtime package installation is needed.

1. Download this repository or clone it:
   ```sh
   git clone https://github.com/mdsinikdho12/DevBuudy.git
   ```
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Choose **Load unpacked** and select the cloned `DevBuudy` folder, the one containing `manifest.json`.
4. Pin DevBuddy from Chrome's Extensions menu if you want its icon in the toolbar.

After pulling updates, click **Reload** on DevBuddy's `chrome://extensions` card. Refresh open web pages to update their save controls. Your saved pages, folders, and custom AI links stay in Chrome's extension storage.

## Use

| Action | Shortcut or location |
| --- | --- |
| Open DevBuddy | Toolbar icon or `Ctrl+Shift+Y` (`Command+Shift+Y` on macOS) |
| Command palette | `Ctrl+K` / `Command+K` while the popup is open |
| Navigate palette | Arrow keys, then Enter; Escape closes it |
| Open most used tools | `Alt+1`–`Alt+6` (`Option+1`–`Option+6` on macOS) |
| Return from a tool | Back button or Escape |
| Save a page | Glass control on HTTP(S) pages or **Save tab** in the popup |
| Copy a Markdown link | Link button beside **Saved pages** or command palette |

Chrome may reserve or remap a shortcut. Check `chrome://extensions/shortcuts` if one does not work.

### Page audit

The audit checks the current page's title, description, canonical URL, language, viewport meta tag, H1 count, first 20 H1–H3 headings, images without an `alt` attribute, and buttons without a simple accessible name. It is a quick review, not a full accessibility or SEO scan. Use **Copy report** to share the results.

### API request tool

Enter an HTTP(S) URL and choose a method. For methods with a body, enter valid JSON. The request goes directly from the popup to the URL you entered. Browser CORS rules may block some endpoints.

## Permissions and data

| Permission | Why it is used |
| --- | --- |
| `storage` | Save pages, folders, custom AI links, and tool usage locally in Chrome. |
| `activeTab` | Read the current tab when you open the extension. |
| `scripting` | Inspect the active page for Page storage and Page audit. |
| HTTP(S) host access | Show the save control on web pages and allow the API request tool to reach entered endpoints. |

DevBuddy does not require an account or send analytics. Saved pages, folders, and custom AI links use the existing `sites`, `folders`, and `customAi` keys in `chrome.storage.local`; tool counts use `toolUsage`. The API request tool sends data only when you run a request, and AI shortcuts open their respective websites. JWT decoding displays token contents but does **not** verify signatures.

The save control cannot appear on Chrome internal pages such as `chrome://extensions`; Chrome does not allow content scripts there.

## Project structure

```text
manifest.json         Chrome Manifest V3 configuration
background.js         Keyboard shortcut fallback
content.js            Page save control
popup/popup.html       Popup layout
popup/popup.css        Popup styles and themes
popup/popup.js         Popup interactions and tools
popup/icons/           AI brand icons and their license
icons/                 DevBuddy SVG source and PNG icon sizes
```

## Contributing

Issues and pull requests are welcome. For a code change:

1. Open an issue or describe the problem in your pull request.
2. Keep the extension dependency-free and avoid adding permissions without explaining why.
3. Preserve the `sites`, `folders`, and `customAi` storage formats so existing installations keep their data.
4. Check JavaScript syntax with `node --check background.js`, `node --check content.js`, and `node --check popup/popup.js`.
5. Load the extension in Chrome and verify the popup and save control in light and dark mode.

The AI brand icons are from [Lobe Icons](https://github.com/lobehub/lobe-icons); their license is included in [`popup/icons/LICENSE`](popup/icons/LICENSE). The DevBuddy icon source is in [`icons/devbuddy.svg`](icons/devbuddy.svg).

## License

DevBuddy is released under the [MIT License](LICENSE). The AI brand icons in `popup/icons/` retain the separate LobeHub [MIT license and attribution](popup/icons/LICENSE).
