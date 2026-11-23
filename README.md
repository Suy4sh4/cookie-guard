# Cookie Guard

A small Chrome extension that keeps pages readable by blocking intrusive overlays and restoring normal text selection.

## Install

1. Download `CookieGuard.zip` from Releases.
2. Extract it anywhere.
3. Open `chrome://extensions`.
4. Enable **Developer mode**.
5. Click **Load unpacked** and select the extracted folder.

## Use

Runs automatically on every page. Press `Alt+Shift+Q` to refresh filters on the current page.

## Contents

| File | Purpose |
| --- | --- |
| `manifest.json` | Extension configuration |
| `background.js` | Event handling |
| `content.js` | Page behavior |
| `popup.html` / `popup.js` | Toolbar panel |
| `icons/` | Toolbar and store icons |
