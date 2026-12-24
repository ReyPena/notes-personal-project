import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import type { Extension } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

interface Palette {
  background: string;
  gutter: string;
  text: string;
  selection: string;
  comment: string;
  keyword: string;
  string: string;
  number: string;
  definition: string;
  property: string;
  tag: string;
  attribute: string;
}

function theme(colors: Palette): Extension {
  return [
    EditorView.theme(
      {
        '&': { backgroundColor: colors.background, color: colors.text },
        '.cm-content': { caretColor: colors.text },
        '.cm-cursor, .cm-dropCursor': { borderLeftColor: colors.text },
        '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection':
          { backgroundColor: colors.selection },
        '.cm-gutters': {
          backgroundColor: colors.gutter,
          color: colors.comment,
          border: 'none',
        },
        '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#ffffff12' },
        '.cm-panels, .cm-tooltip': { backgroundColor: colors.gutter, color: colors.text },
      },
      { dark: true },
    ),
    syntaxHighlighting(
      HighlightStyle.define([
        { tag: tags.comment, color: colors.comment },
        { tag: [tags.keyword, tags.operatorKeyword, tags.modifier], color: colors.keyword },
        { tag: [tags.string, tags.special(tags.string), tags.regexp], color: colors.string },
        { tag: [tags.number, tags.bool, tags.null, tags.atom, tags.unit], color: colors.number },
        { tag: tags.definition(tags.variableName), color: colors.definition },
        { tag: [tags.propertyName, tags.className], color: colors.property },
        { tag: tags.tagName, color: colors.tag },
        { tag: tags.attributeName, color: colors.attribute },
      ]),
    ),
  ];
}

/** The three themes the 2016 version offered, with comments lightened to be readable. */
export const codeThemes = {
  seti: {
    name: 'Seti',
    extension: theme({
      background: '#151718',
      gutter: '#0e1112',
      text: '#cfd2d1',
      selection: '#2f4a57',
      comment: '#7d949e',
      keyword: '#e6cd69',
      string: '#55b5db',
      number: '#e8747a',
      definition: '#9fca56',
      property: '#b88ad6',
      tag: '#55b5db',
      attribute: '#9fca56',
    }),
  },
  monokai: {
    name: 'Monokai',
    extension: theme({
      background: '#272822',
      gutter: '#272822',
      text: '#f8f8f2',
      selection: '#49483e',
      comment: '#a39e86',
      keyword: '#ff6a9b',
      string: '#e6db74',
      number: '#b796ff',
      definition: '#fd971f',
      property: '#a6e22e',
      tag: '#ff6a9b',
      attribute: '#a6e22e',
    }),
  },
  rubyblue: {
    name: 'Ruby Blue',
    extension: theme({
      background: '#112435',
      gutter: '#1f4661',
      text: '#ffffff',
      selection: '#38566f',
      comment: '#a8b4bd',
      keyword: '#ff7dff',
      string: '#f08047',
      number: '#82c6e3',
      definition: '#ffffff',
      property: '#7bd827',
      tag: '#7bd827',
      attribute: '#82c6e3',
    }),
  },
} as const;

export type CodeThemeId = keyof typeof codeThemes;
