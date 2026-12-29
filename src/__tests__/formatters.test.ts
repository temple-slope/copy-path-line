import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import type { Selection, TextDocument } from 'vscode';
import type { FormatConfig } from '../config';
import {
  formatFullPath,
  formatMarkdown,
  formatPath,
  formatPathLine,
} from '../formatters';

const defaults: FormatConfig = {
  atPrefix: true,
  rangeSeparator: 'dash',
  exitVisualModeAfterCopy: true,
};

// Lines are 0-based, as in the VSCode API.
function selection(startLine: number, endLine: number, isEmpty = false): Selection {
  return {
    start: { line: startLine, character: 0 },
    end: { line: endLine, character: isEmpty ? 0 : 1 },
    isEmpty,
  } as unknown as Selection;
}

function document(text: string, languageId = 'typescript'): TextDocument {
  return {
    languageId,
    getText: () => text,
    lineAt: () => ({ text }),
  } as unknown as TextDocument;
}

test('formatPathLine: single line', () => {
  assert.equal(formatPathLine('src/a.ts', selection(9, 9), defaults), '@src/a.ts:10');
});

test('formatPathLine: range with the default separator', () => {
  assert.equal(formatPathLine('src/a.ts', selection(9, 24), defaults), '@src/a.ts:10-25');
});

test('formatPathLine: pre-0.1.0 format', () => {
  const cfg: FormatConfig = { ...defaults, atPrefix: false, rangeSeparator: 'colon' };
  assert.equal(formatPathLine('src/a.ts', selection(9, 24), cfg), 'src/a.ts:10:25');
});

test('formatPath and formatFullPath follow atPrefix', () => {
  const plain: FormatConfig = { ...defaults, atPrefix: false };
  assert.equal(formatPath('src/a.ts', defaults), '@src/a.ts');
  assert.equal(formatPath('src/a.ts', plain), 'src/a.ts');
  assert.equal(formatFullPath('/repo/src/a.ts', defaults), '@/repo/src/a.ts');
  assert.equal(formatFullPath('/repo/src/a.ts', plain), '/repo/src/a.ts');
});

test('formatMarkdown: selected text in a fenced block', () => {
  assert.equal(
    formatMarkdown('src/a.ts', selection(0, 1), document('a();\nb();'), defaults),
    '@src/a.ts:1-2\n```typescript\na();\nb();\n```',
  );
});

test('formatMarkdown: empty selection copies the current line', () => {
  assert.equal(
    formatMarkdown('src/a.ts', selection(4, 4, true), document('a();'), defaults),
    '@src/a.ts:5\n```typescript\na();\n```',
  );
});

test('formatMarkdown: fence is longer than any backtick run in the code', () => {
  assert.equal(
    formatMarkdown('a.md', selection(0, 2), document('```js\nx\n```', 'markdown'), defaults),
    '@a.md:1-3\n````markdown\n```js\nx\n```\n````',
  );
});
