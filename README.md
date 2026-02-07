# UI Annotator Bookmarklet

A zero-dependency bookmarklet that injects a visual annotation overlay onto any webpage. Click elements, leave comments, then copy structured JSON or Markdown for pasting into an AI coding agent.

## Setup

1. Open `bookmarklet.txt`
2. Copy the entire contents (it starts with `javascript:`)
3. In your browser, create a new bookmark (right-click the bookmarks bar > "Add Bookmark")
4. Paste the copied text into the **URL** field
5. Name it something like "Annotate UI"

## Usage

1. Navigate to any webpage you want to annotate
2. Click the bookmarklet in your bookmarks bar
3. Your cursor becomes a crosshair — hover over elements to highlight them
4. Click an element to open a comment input
5. Type your feedback and press **Enter** (or click **Save**). Use **Shift+Enter** for newlines.
6. A numbered red badge pins to the element
7. Repeat for as many elements as needed

### Control Panel (bottom-right)

- **Copy JSON** — copies all annotations as structured JSON to clipboard
- **Copy Markdown** — copies as formatted Markdown, ready to paste into Claude Code or another AI agent
- **Clear All** — removes all annotations and badges
- **Exit** — deactivates annotation mode and cleans up (also triggered by pressing Escape)

## Output Formats

### JSON

```json
[
  {
    "index": 1,
    "selector": "#hero > .cta-button",
    "tag": "button",
    "classes": ["cta-button", "primary"],
    "id": null,
    "textContent": "Get Started",
    "comment": "Make this 44px tall for mobile tap targets",
    "rect": { "x": 120, "y": 450, "width": 200, "height": 36 },
    "computedStyles": {
      "fontSize": "14px",
      "color": "rgb(255,255,255)",
      "backgroundColor": "rgb(59,130,246)",
      "padding": "8px 16px",
      "margin": "0px"
    }
  }
]
```

### Markdown

```
## UI Annotations

### 1. `#hero > .cta-button` (button)
- **Comment:** Make this 44px tall for mobile tap targets
- **Current text:** "Get Started"
- **Styles:** font-size: 14px, color: rgb(255,255,255), bg: rgb(59,130,246), padding: 8px 16px
- **Bounding box:** 200x36 at (120, 450)
```

## Using with Claude Code

1. Annotate the UI issues on the running page
2. Click **Copy Markdown** (or **Copy JSON** for programmatic use)
3. Paste into Claude Code with a message like:

> Here are the UI issues I found on the dashboard page. Please fix them:
>
> [pasted annotations]

The selector paths, computed styles, and bounding boxes give the agent enough context to locate and fix each element.

## Compatibility

- Works on any page including `file://` URLs
- All styles are namespaced with `__annotator-` to avoid host page collisions
- Uses `z-index: 2147483647` to stay above all page content
- Event listeners use capture phase to intercept before the page's own handlers

## Files

- `annotator.js` — full readable source
- `annotator.min.js` — minified version
- `bookmarklet.txt` — the `javascript:` URL ready to use as a bookmark
