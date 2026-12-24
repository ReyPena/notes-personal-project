import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  LucideBold,
  LucideItalic,
  LucideLink,
  LucideList,
  LucideListOrdered,
  LucideMinus,
  LucideRedo2,
  LucideRemoveFormatting,
  LucideStrikethrough,
  LucideSubscript,
  LucideSuperscript,
  LucideTable,
  LucideUnderline,
  LucideUndo2,
} from '@lucide/angular';
import { type ChainedCommands, Editor } from '@tiptap/core';
import { richTextExtensions } from './rich-text-extensions';

const fonts = [
  { name: 'Default font', value: '' },
  { name: 'Georgia', value: 'Georgia, serif' },
  { name: 'Arial', value: 'Arial, sans-serif' },
  { name: 'Courier New', value: 'Courier New, monospace' },
];
const sizes = ['12px', '14px', '18px', '24px', '32px'];
const lineHeights = ['1', '1.25', '1.5', '2', '3'];

/** Shows formatted text, and edits it unless it is read-only. */
@Component({
  selector: 'app-rich-text',
  imports: [
    LucideBold,
    LucideItalic,
    LucideLink,
    LucideList,
    LucideListOrdered,
    LucideMinus,
    LucideRedo2,
    LucideRemoveFormatting,
    LucideStrikethrough,
    LucideSubscript,
    LucideSuperscript,
    LucideTable,
    LucideUnderline,
    LucideUndo2,
  ],
  templateUrl: './rich-text.html',
  styleUrl: './rich-text.css',
  host: { '[class.editable]': '!readonly()' },
})
export class RichText {
  readonly value = model('');
  readonly readonly = input(false);

  protected readonly fonts = fonts;
  protected readonly sizes = sizes;
  protected readonly lineHeights = lineHeights;
  protected readonly linkOpen = signal(false);

  private readonly surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly editor = signal<Editor | undefined>(undefined);
  /** Counts editor transactions, so that the toolbar follows the cursor. */
  private readonly revision = signal(0);

  protected readonly state = computed(() => {
    this.revision();
    const editor = this.editor();
    if (!editor) return undefined;
    const style = editor.getAttributes('textStyle');
    return {
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      superscript: editor.isActive('superscript'),
      subscript: editor.isActive('subscript'),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      link: editor.isActive('link'),
      table: editor.isActive('table'),
      href: (editor.getAttributes('link')['href'] as string | undefined) ?? '',
      block: currentBlock(editor),
      align: ['center', 'right', 'justify'].find((textAlign) => editor.isActive({ textAlign })) ?? 'left',
      font: (style['fontFamily'] as string | null) ?? '',
      size: (style['fontSize'] as string | null) ?? '',
      lineHeight: (style['lineHeight'] as string | null) ?? '',
      color: toHex(style['color'], '#2b2d33'),
      background: toHex(style['backgroundColor'], '#ffffff'),
      canUndo: editor.can().undo(),
      canRedo: editor.can().redo(),
    };
  });

  constructor() {
    afterNextRender(() => {
      const editable = !this.readonly();
      this.editor.set(
        new Editor({
          element: this.surface().nativeElement,
          extensions: richTextExtensions(editable),
          content: this.value(),
          editable,
          editorProps: editable
            ? { attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Text' } }
            : {},
          onTransaction: () => this.revision.update((count) => count + 1),
          onUpdate: ({ editor }) => this.value.set(editor.getHTML()),
        }),
      );
    });

    effect(() => {
      const value = this.value();
      untracked(() => {
        const editor = this.editor();
        if (editor && editor.getHTML() !== value) {
          editor.commands.setContent(value, { emitUpdate: false });
        }
      });
    });

    inject(DestroyRef).onDestroy(() => this.editor()?.destroy());
  }

  /** Stops toolbar buttons from taking the focus away from the text. */
  protected keepSelection(event: MouseEvent) {
    if ((event.target as Element).closest('button')) event.preventDefault();
  }

  protected run(command: (chain: ChainedCommands) => ChainedCommands) {
    const editor = this.editor();
    if (editor) command(editor.chain().focus()).run();
  }

  protected setBlock(value: string) {
    this.run((chain) => {
      if (value === 'quote') return chain.setParagraph().setBlockquote();
      if (value === 'code') return chain.setCodeBlock();
      const plain = this.editor()?.isActive('blockquote') ? chain.unsetBlockquote() : chain;
      if (value === 'paragraph') return plain.setParagraph();
      return plain.setHeading({ level: Number(value) as 1 | 2 | 3 });
    });
  }

  protected setFont(font: string) {
    this.run((chain) => (font ? chain.setFontFamily(font) : chain.unsetFontFamily()));
  }

  protected setSize(size: string) {
    this.run((chain) => (size ? chain.setFontSize(size) : chain.unsetFontSize()));
  }

  protected setLineHeight(height: string) {
    this.run((chain) => (height ? chain.setLineHeight(height) : chain.unsetLineHeight()));
  }

  protected applyLink(address: string) {
    const url = address.trim();
    this.linkOpen.set(false);
    this.run((chain) => {
      const link = chain.extendMarkRange('link');
      if (!url) return link.unsetLink();
      return link.setLink({ href: /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}` });
    });
  }
}

function currentBlock(editor: Editor): string {
  if (editor.isActive('codeBlock')) return 'code';
  if (editor.isActive('blockquote')) return 'quote';
  const level = [1, 2, 3].find((candidate) => editor.isActive('heading', { level: candidate }));
  return level ? String(level) : 'paragraph';
}

/** Color inputs only accept #rrggbb, while pasted text may use rgb(). */
function toHex(color: unknown, fallback: string): string {
  if (typeof color !== 'string') return fallback;
  if (/^#[\da-f]{6}$/i.test(color)) return color;
  const channels = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color)?.slice(1, 4);
  if (!channels) return fallback;
  return '#' + channels.map((channel) => Number(channel).toString(16).padStart(2, '0')).join('');
}
