import TurndownService from 'turndown';
import { readFileSync, writeFileSync } from 'fs';

const html = readFileSync('/tmp/reddit-extract/post.html', 'utf8');
const td = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  hr: '---',
  bulletListMarker: '-',
});

// Strip Reddit CSS classes from headings
td.addRule('cleanHeadings', {
  filter: ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  replacement: (content, node) => {
    const level = Number(node.nodeName.charAt(1));
    return '\n\n' + '#'.repeat(level) + ' ' + content.trim() + '\n\n';
  }
});

// Wrap <pre> blocks in fenced code blocks
td.addRule('preToFenced', {
  filter: 'pre',
  replacement: (content, node) => {
    // Get raw text content to avoid escaping issues
    const raw = node.textContent;
    return '\n\n```\n' + raw + '\n```\n\n';
  }
});

const md = td.turndown(html);
writeFileSync('/tmp/reddit-extract/post.md', md);
console.log('Done');
