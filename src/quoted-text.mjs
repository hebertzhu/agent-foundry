// Copyright (c) 2026 Lovecast Inc. · MIT · licenses/Orca.txt
// https://github.com/stablyai/orca/blob/v1.4.329/src/shared/quoted-text-fence.ts
// fenceQuotedText ported to JavaScript. Apply Orca's Codex dollar escaping
// only to selected excerpts, handoff text and diagnostic blocks.
/** Text between markers it cannot close: the closing marker is one longer than the text's longest
 *  run of '>' (at least three), found in one pass so a long run of '>' costs no more than other text. */
export function fenceQuotedText(text) {
  let longest = 0
  let run = 0
  for (let index = 0; index < text.length; index += 1) {
    run = text.charCodeAt(index) === 62 ? run + 1 : 0
    longest = Math.max(longest, run)
  }
  const length = Math.max(3, longest + 1)
  return ['<'.repeat(length), text, '>'.repeat(length)].join('\n')
}

export function quotedData(text, codex = false) {
  return fenceQuotedText(codex ? text.replaceAll('$', '\\u0024') : text)
}
