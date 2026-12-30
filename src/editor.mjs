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

export function openEditor({ parent, name, text, readOnly, nonce, save }) {
  const view = new EditorView({
    parent,
    doc: text,
    extensions: [
      EditorView.cspNonce.of(nonce),
      basicSetup,
      oneDark,
      language(name),
      EditorState.readOnly.of(readOnly),
      EditorView.editable.of(!readOnly),
      EditorView.contentAttributes.of({ 'aria-label': name }),
      EditorView.theme({
        '&': { height: 'min(58dvh, 650px)', backgroundColor: '#111214', fontSize: '13px' },
        '.cm-scroller': { fontFamily: 'Plex, Consolas, monospace', overflow: 'auto', lineHeight: '1.7' },
        '.cm-gutters': { backgroundColor: '#161719', color: '#94979e', borderRight: '1px solid #2a2b2f' },
        '.cm-activeLine': { backgroundColor: '#ffffff07' },
      }),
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
  return { value: () => view.state.doc.toString(), destroy: () => view.destroy() }
}
