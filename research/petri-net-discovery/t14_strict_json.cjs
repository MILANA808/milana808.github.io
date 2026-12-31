'use strict';
// Parse JSON only after checking duplicate decoded keys at every object depth.
function parseStrictJson(bytes) {
  const source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  const value = JSON.parse(source);
  const tokens = source.match(/"(?:\\.|[^"\\])*"|[{}\[\],:]/g) || [];
  const stack = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === '{') stack.push(new Set());
    else if (token === '[') stack.push(null);
    else if (token === '}' || token === ']') stack.pop();
    else if (token.startsWith('"') && tokens[i + 1] === ':') {
      const key = JSON.parse(token);
      const keys = stack[stack.length - 1];
      if (keys.has(key)) throw new Error('duplicate JSON key: ' + key);
      keys.add(key);
    }
  }
  return value;
}
module.exports = { parseStrictJson };
