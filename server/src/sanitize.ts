import sanitizeHtml from 'sanitize-html';

const color = [
  /^#[0-9a-f]{3,8}$/i,
  /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*[\d.]+\s*)?\)$/i,
];
const pixels = [/^\d{1,4}(\.\d+)?px$/];

/** Keeps only the markup that the app's text editor can produce. */
export function sanitizeRichText(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      'p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'pre', 'code',
      'strong', 'em', 'u', 's', 'sub', 'sup', 'span', 'a', 'ul', 'ol', 'li',
      'table', 'colgroup', 'col', 'tbody', 'tr', 'th', 'td',
    ],
    allowedAttributes: {
      '*': ['style'],
      a: ['href', 'target', 'rel'],
      ol: ['start'],
      th: ['colspan', 'rowspan', 'colwidth'],
      td: ['colspan', 'rowspan', 'colwidth'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    allowedStyles: {
      '*': {
        color,
        'background-color': color,
        'font-size': pixels,
        'font-family': [/^[\w\s,"'-]{1,100}$/],
        'line-height': [/^\d(\.\d+)?$/],
        'text-align': [/^(left|right|center|justify)$/],
        width: pixels,
        'min-width': pixels,
      },
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {
        target: '_blank',
        rel: 'noopener noreferrer nofollow',
      }),
    },
  });
}
