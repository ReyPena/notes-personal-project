import { Editor } from '@tiptap/core';
import { richTextExtensions } from './rich-text-extensions';

function roundTrip(content: string) {
  const editor = new Editor({ extensions: richTextExtensions(true), content });
  const html = editor.getHTML();
  editor.destroy();
  return html;
}

describe('rich text', () => {
  it('keeps the formatting that the toolbar offers', () => {
    const html = roundTrip(
      '<h2 style="text-align: center">Title</h2>' +
        '<p><u>u</u><s>s</s><sup>2</sup><sub>3</sub><span style="font-size: 18px">big</span></p>',
    );
    expect(html).toContain('<h2 style="text-align: center;">Title</h2>');
    expect(html).toContain('<u>u</u><s>s</s><sup>2</sup><sub>3</sub>');
    expect(html).toContain('font-size: 18px');
  });

  it('drops scripts, event handlers and javascript links', () => {
    const html = roundTrip(
      '<p onclick="x()">Hi</p><script>alert(1)</script><img src=x onerror=alert(1)>' +
        '<p><a href="javascript:alert(1)">go</a></p>',
    );
    expect(html).toContain('Hi');
    expect(html).not.toMatch(/script|onclick|onerror|<img/);
  });
});
