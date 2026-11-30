/** The built-in snippet: "Launch.tsx", eleven lines, tokenized for the
 *  syntax colours. Each line is a set of `[token, text]` pairs; `TEXT`
 *  is what the copy button puts on the clipboard. */

/** Syntax token kinds: `k` keyword, `f` component, `t` tag, `a` attribute,
 *  `s` string, `n` number, `p` punctuation. */
export type CopyFieldToken = 'k' | 'f' | 't' | 'a' | 's' | 'n' | 'p'

export type CopyFieldLine = Array<[CopyFieldToken, string]>

export const SNIPPET_LINES: CopyFieldLine[] = [
  [['k', 'import'], ['p', ' { '], ['f', 'Confetti'], ['p', ' } '], ['k', 'from'], ['p', ' '], ['s', '"bencho"'], ['p', ';']],
  [],
  [['k', 'export'], ['p', ' '], ['k', 'function'], ['p', ' '], ['f', 'Launch'], ['p', '() {']],
  [['k', '  return'], ['p', ' (']],
  [['t', '    <Confetti']],
  [['a', '      amount'], ['p', '={'], ['n', '120'], ['p', '}']],
  [['a', '      spread'], ['p', '={'], ['n', '90'], ['p', '}']],
  [['a', '      palette'], ['p', '="'], ['s', 'colour'], ['p', '"']],
  [['p', '    />']],
  [['p', '  );']],
  [['p', '}']],
]

export const SNIPPET_TEXT = SNIPPET_LINES
  .map((line) => line.map(([, value]) => value).join(''))
  .join('\n')
