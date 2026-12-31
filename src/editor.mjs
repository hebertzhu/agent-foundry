import { basicSetup } from 'codemirror'
import { EditorView, keymap } from '@codemirror/view'
import { EditorState } from '@codemirror/state'
import { indentWithTab } from '@codemirror/commands'
import { oneDark } from '@codemirror/theme-one-dark'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { markdown } from '@codemirror/lang-markdown'
import { json } from '@codemirror/lang-json'
import { go } from '@codemirror/lang-go'
import { rust } from '@codemirror/lang-rust'
import { cpp } from '@codemirror/lang-cpp'

function language(name) {
  const ext = name.toLowerCase().split('.').pop()
  if (['js', 'cjs', 'mjs', 'ts', 'tsx', 'jsx', 'mts', 'cts'].includes(ext))
    return javascript({ typescript: ext.includes('ts'), jsx: ext.endsWith('x') })
  const parser = {
    py: python,
    html,
    htm: html,
    css,
    md: markdown,
    json,
    go,
    rs: rust,
    cpp,
    c: cpp,
    h: cpp,
    hpp: cpp,
  }[ext]
  return typeof parser === 'function' ? parser() : []
}

export function openEditor({ parent, name, text, readOnly, nonce, save, onChange }) {
  const view = new EditorView({
    parent,
    doc: text,
    extensions: [
      EditorView.cspNonce.of(nonce),
      basicSetup,
      EditorView.updateListener.of((update) => {
        if (update.docChanged || update.selectionSet)
          onChange?.(update.state.doc.lineAt(update.state.selection.main.head).number, update.docChanged)
      }),
      language(name),
      EditorState.readOnly.of(readOnly),
      EditorView.editable.of(!readOnly),
      EditorView.contentAttributes.of({ 'aria-label': name }),
      EditorView.theme({
        '&': { height: 'min(50dvh, 610px)', backgroundColor: '#0d1524', fontSize: '13px' },
        '.cm-scroller': { fontFamily: 'Plex, Consolas, monospace', overflow: 'auto', lineHeight: '1.7' },
        '.cm-gutters': { backgroundColor: '#101b2d', color: '#9bacc6', borderRight: '1px solid #253249' },
        '.cm-activeLine': { backgroundColor: '#131e31' },
        '.cm-activeLineGutter': {backgroundColor:'#1c304c',color:'#fff'},
      }),
      oneDark,
      keymap.of([
        {
          key: 'Mod-s',
          run: () => {
            if (!readOnly) save()
            return true
          },
        },
        indentWithTab,
      ]),
    ],
  })
  view.focus()
  return {
    value: () => view.state.doc.toString(),
    jump: (line, column = 0, length = 0) => {
      const doc = view.state.doc
      const row = doc.line(Math.min(Math.max(1, line), doc.lines))
      const from = Math.min(row.to, row.from + Math.max(0, column))
      view.dispatch({
        selection: { anchor: from, head: Math.min(from + length, row.to) },
        effects: EditorView.scrollIntoView(from, { y: 'center', x: 'nearest' }),
      })
      view.focus()
      onChange?.(row.number, false)
    },
    destroy: () => view.destroy(),
  }
}
