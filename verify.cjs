'use strict';

const assert = require('node:assert/strict');
const p = require('./dist/engine.js');

// Reconstruct each five-by-five grid directly from its six answers, without
// using the engine's list of cell indices or intersection lookups.
function grid(answers) {
  assert.equal(new Set(answers).size, 6);
  for (const word of answers) {
    assert.match(word, /^[A-Z]{5}$/);
    assert(p.words[word]);
  }
  const [a,b,c,d,e,f] = answers;
  for (const [i, word] of [d,e,f].entries()) {
    assert.equal(word[0] + word[2] + word[4], a[2*i] + b[2*i] + c[2*i]);
  }
  return a + d[1] + '#' + e[1] + '#' + f[1] + b + d[3] + '#' + e[3] + '#' + f[3] + c;
}

const archive = p.archive();
const unique = new Set();
for (const answers of archive) {
  grid(answers);
  const key = answers.join('');
  const transpose = key.slice(15) + key.slice(0,15);
  assert(!unique.has(key) && !unique.has(transpose));
  unique.add(key);
}
assert.equal(unique.size, 11690);

function misplaced(expected, state) {
  return Array.from([...expected].keys())
    .filter(i => expected[i] !== state[i]);
}
function replay(solution, state) {
  let turns = 0;
  while (solution !== state) {
    const loose = misplaced(solution, state);
    const [i,j] = p.hint(solution, state);
    assert(loose.includes(i) && loose.includes(j));
    assert.notEqual(state[i], state[j]);
    const letters = [...state];
    [letters[i],letters[j]] = [letters[j],letters[i]];
    state = letters.join('');
    assert(misplaced(solution, state).length < loose.length);
    turns++;
  }
  assert.equal(p.hint(solution, state), null);
  return turns;
}

function check(id) {
  const edition = p.puzzle(id);
  assert.deepEqual(p.puzzle(id), edition);
  const { start, solution, answers, par } = edition;
  assert.equal(grid(answers), solution);
  assert.deepEqual([...start].sort(), [...solution].sort());
  const loose = misplaced(solution, start);
  // A swap repairs at most two letters. A replay meeting this lower bound
  // is an independent certificate that the published par is optimal.
  assert.equal(loose.length, 2 * par);
  assert.equal(replay(solution, start), par);
  for (let i = 1; i < loose.length; i++) {
    const changed = p.swap(start, loose[0], loose[i]);
    replay(solution, changed);
  }
  return answers;
}
const campaign = Array.from({ length:12 }, (_,i) => check(String(i+1)));
assert.equal(new Set(campaign.flat()).size, 72);
for (let n = 1; n <= 1024; n++) check('X' + n);
check('D2026-12-12');
console.log('Verified 11,690 distinct crossword layouts, 12 editions, 1 daily and 1,024 extra puzzles.');
