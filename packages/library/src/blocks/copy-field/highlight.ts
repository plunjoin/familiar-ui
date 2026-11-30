import type { CopyFieldLine, CopyFieldToken } from './snippet'

/** A tiny single-pass highlighter for C-flavoured code (TS, JS, and
 *  friends), mapping onto the family's token colours: keywords pink,
 *  constructors and calls purple, strings orange, numbers blue, the rest
 *  the quiet punctuation ink. Built for a streaming feed — an unterminated
 *  string or comment at the end of a line still colours, and a block
 *  comment carries across lines.
 */
const KEYWORDS = new Set([
  'import', 'export', 'from', 'default', 'const', 'let', 'var', 'function',
  'return', 'if', 'else', 'for', 'of', 'in', 'while', 'do', 'switch', 'case',
  'break', 'continue', 'new', 'class', 'extends', 'implements', 'await',
  'async', 'type', 'interface', 'enum', 'this', 'super', 'throw', 'try',
  'catch', 'finally', 'typeof', 'instanceof', 'void', 'delete', 'yield',
  'static', 'public', 'private', 'protected', 'readonly', 'as', 'satisfies',
])

const TOKEN_RE =
  /^(\/\/[^\n]*|\/\*|"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|`(?:\\.|[^`\\])*`?|\d[\d_]*(?:\.\d+)?\b|[A-Za-z_$][\w$]*|\s+|[\s\S])/

export function highlightCode(code: string): CopyFieldLine[] {
  let inBlock = false
  return code.split('\n').map((line) => {
    const out: CopyFieldLine = []
    let rest = line
    while (rest.length > 0) {
      if (inBlock) {
        const end = rest.indexOf('*/')
        if (end === -1) {
          out.push(['p', rest])
          rest = ''
        } else {
          out.push(['p', rest.slice(0, end + 2)])
          rest = rest.slice(end + 2)
          inBlock = false
        }
        continue
      }
      const match = TOKEN_RE.exec(rest)
      const token = match?.[1] ?? ''
      rest = rest.slice(token.length)
      if (token === '/*') {
        inBlock = true
        out.push(['p', token])
        continue
      }
      if (token.startsWith('//') || token.startsWith('"') || token.startsWith("'") || token.startsWith('`')) {
        out.push(['s', token])
        continue
      }
      if (/^\d/.test(token)) {
        out.push(['n', token])
        continue
      }
      if (/^[A-Za-z_$]/.test(token)) {
        if (KEYWORDS.has(token)) {
          out.push(['k', token])
          continue
        }
        // A call or a constructor reads as the purple ink: an identifier
        // with `(` hard behind it, or one written in upper camel case.
        if (/^\s*\(/.test(rest) || /^[A-Z]/.test(token)) {
          out.push(['f', token])
          continue
        }
        out.push(['p', token])
        continue
      }
      out.push(['p', token])
    }
    return out
  })
}
