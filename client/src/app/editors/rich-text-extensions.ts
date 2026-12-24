import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import { TextStyleKit } from '@tiptap/extension-text-style';
import StarterKit from '@tiptap/starter-kit';

// Anything added here must also be allowed by the server in sanitize.ts.
export const richTextExtensions = (editable: boolean) => [
  StarterKit.configure({
    link: { openOnClick: !editable, defaultProtocol: 'https' },
  }),
  Subscript,
  Superscript,
  TableKit,
  TextAlign.configure({ types: ['heading', 'paragraph'] }),
  TextStyleKit,
];
