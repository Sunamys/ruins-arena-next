import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

// Every chat reads CLAUDE.md at its start, and it once grew to 160,000 letters. What belongs to one topic goes into notes/.
test('the main notes stay short, and point to all the others', () => {
  const main = readFileSync('CLAUDE.md', 'utf8')
  assert.ok(main.length < 25000, `CLAUDE.md has ${main.length} letters: move what belongs to one topic into notes/`)
  for (const f of readdirSync('notes')) assert.ok(main.includes(`\`notes/${f}\``), `${f} is missing in the table of CLAUDE.md`)
})

// The repository is public. The game note has a section that its owner keeps out of GitHub.
test('the copy of the game note leaves out what is private', () => {
  const copy = readFileSync('GAME_NOTE.md', 'utf8')
  assert.ok(!/not for GitHub|^#+.*private|[A-Z]:\\/im.test(copy), 'a private section was copied')
})
