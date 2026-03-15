# reddit-extract

Extract Reddit posts and comments as clean Markdown using Chrome DevTools MCP and [turndown](https://github.com/mixmark-io/turndown).

## Prerequisites

- Node.js with pnpm
- Chrome DevTools MCP server connected to a running Chrome instance
- `turndown` installed (`pnpm install`)

## Setup

```bash
cd reddit-extract
pnpm install
```

## Usage (Agent Workflow)

### Step 1: Navigate to the Reddit post

```
mcp__chrome-devtools__navigate_page(type="url", url="https://www.reddit.com/r/<subreddit>/comments/<id>/<slug>")
```

### Step 2: Extract the post body HTML

Use `evaluate_script` to pull the article content:

```js
// Post body
() => {
  const el = document.querySelector('[slot="text-body"]');
  if (!el) return null;
  const content = el.querySelector('[property="schema:articleBody"]');
  return content ? content.innerHTML : el.innerHTML;
}
```

### Step 3: Extract comments (optional)

```js
// All top-level comments
() => {
  const comments = document.querySelectorAll('shreddit-comment');
  return Array.from(comments).map(c => {
    const body = c.querySelector('[slot="comment-body"]');
    const author = c.getAttribute('author');
    const depth = c.getAttribute('depth');
    return {
      author,
      depth: Number(depth),
      html: body ? body.innerHTML : ''
    };
  });
}
```

Note: Reddit lazy-loads comments. You may need to scroll down or click "load more" to populate all comments in the DOM. Use `mcp__chrome-devtools__click` on expand buttons and `mcp__chrome-devtools__evaluate_script` to scroll:

```js
() => { window.scrollTo(0, document.body.scrollHeight); return 'scrolled'; }
```

### Step 4: Save extracted HTML to `post.html`

Write the HTML string returned by `evaluate_script` to `post.html` (or `comments.html`).

### Step 5: Convert to Markdown

```bash
node convert.mjs
```

This reads `post.html`, converts it via turndown, and writes `post.md`.

## How `convert.mjs` works

The script uses turndown with two custom rules:

1. **Clean headings** — strips Reddit's CSS classes from `<h1>`–`<h6>` tags
2. **Fenced code blocks** — converts `<pre>` elements to fenced ``` blocks using raw `textContent` (avoids HTML entity escaping issues)

## Adapting for comments

To convert comments, modify `convert.mjs` to read from a different input file, or create a wrapper script that iterates over the comment JSON array, converts each `html` field, and outputs a single Markdown file with author attribution:

```js
import TurndownService from 'turndown';

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
const comments = JSON.parse(readFileSync('comments.json', 'utf8'));

const md = comments.map(c => {
  const indent = '  '.repeat(c.depth);
  const body = td.turndown(c.html);
  return `${indent}**${c.author}:**\n\n${body}`;
}).join('\n\n---\n\n');

writeFileSync('comments.md', md);
```

## Troubleshooting

- **`WebFetch` blocked by Reddit** — Reddit blocks direct HTTP fetches and API calls without auth. Chrome DevTools bypasses this since you're using a real browser session.
- **`innerText` loses formatting** — Always use `innerHTML` to preserve bold, links, code blocks, etc. Let turndown handle the HTML-to-Markdown conversion deterministically.
- **Comments not loading** — Reddit uses infinite scroll. Scroll the page and wait for elements to appear before extracting.
- **Login wall** — If Reddit shows a login prompt, log in manually in Chrome first, then re-navigate via the MCP tool.
