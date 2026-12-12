(function (root) {
  'use strict';

  const words = typeof module === 'undefined' ? root.PressWords : require('./words.js');
  const runs = [[0, 1, 2, 3, 4], [10, 11, 12, 13, 14], [20, 21, 22, 23, 24],
    [0, 5, 10, 15, 20], [2, 7, 12, 17, 22], [4, 9, 14, 19, 24]];
  const numbers = [1, 4, 5, 1, 2, 3];
  const editions = [
    'SPACE GLOBE TODAY SIGHT AVOID ENEMY',
    'FRAME CHINA SWEET FOCUS AGILE EXACT',
    'COAST IMAGE FIELD CHIEF AWAKE TREND',
    'MAPLE GUIDE CHEST MAGIC PRIZE EVENT',
    'FINAL LOGIC ENTRY FALSE NIGHT LUCKY',
    'ANGLE SCORE EMPTY AISLE GROUP EVERY',
    'MUSIC DRIVE ACTOR MEDIA SHIFT CLEAR',
    'BRUSH EXTRA DELAY BREAD UNTIL HEAVY',
    'CROWN ALTAR RANGE CHAIR OFTEN NURSE',
    'CRAFT ALIBI SPEAK CLASS ALIVE THINK',
    'ANGEL BROWN MATCH ALBUM GHOST LUNCH',
    'CLOTH INNER BARGE CLIMB OWNER HORSE'
  ];
  function rng(seed) {
    let state = 2166136261;
    for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
    return n => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return Math.floor((state / 4294967296) * n);
    };
  }

  // Index the three intersections of every word by prefix. A legal trio of
  // rows is one whose columns are all represented in the full index.
  let grids;
  function archive() {
    if (grids) return grids;
    const entries = Object.keys(words);
    const columns = {}, pairs = {}, starters = {};
    for (const w of entries) {
      const prefix = w[0] + w[2];
      (columns[prefix + w[4]] ??= []).push(w);
      (starters[w[0]] ??= []).push(w);
      (pairs[prefix] ??= new Set()).add(w[4]);
    }
    grids = [];
    for (const a of entries) {
      if (!starters[a[2]] || !starters[a[4]]) continue;
      for (const b of entries) {
        const p = a[0] + b[0], q = a[2] + b[2], r = a[4] + b[4];
        if (a === b || !pairs[p] || !pairs[q] || !pairs[r]) continue;
        for (const lead of pairs[p]) {
          for (const c of starters[lead] || []) {
            if (a === c || b === c || !columns[q + c[2]] || !columns[r + c[4]]) continue;
            for (const d of columns[p + lead]) {
              // Transposed grids are the same edition.
              if (a <= d) continue;
              for (const e of columns[q + c[2]]) {
                for (const f of columns[r + c[4]]) {
                  const candidate = [a, b, c, d, e, f];
                  if (new Set(candidate).size === 6) grids.push(candidate);
                }
              }
            }
          }
        }
      }
    }
    return grids;
  }

  function swap(state, i, j) {
    const letters = state.split('');
    [letters[i], letters[j]] = [letters[j], letters[i]];
    return letters.join('');
  }
  function loose(solution, state) {
    const result = [];
    for (let i = 0; i < solution.length; i++) if (solution[i] !== state[i]) result.push(i);
    return result;
  }
  function puzzle(id) {
    const random = rng('pocketpress1/' + id);
    const issue = Number(id);
    const answers = editions[issue - 1]?.split(' ') || archive()[random(archive().length)];
    const par = Number.isInteger(issue) ? [3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 9][issue - 1] : 4 + random(4);
    const chars = Array(25).fill('#');
    answers.forEach((word, w) => runs[w].forEach((i, j) => chars[i] = word[j]));
    const solution = chars.join('');
    let state = solution;
    const remaining = chars.flatMap((letter, i) => letter === '#' ? [] : [i]);
    // Each pair displaces two different letters. No move can correct more
    // than two places, so the number of pairs is an exact lower bound.
    for (let s = 0; s < par; s++) {
      const candidates = remaining.flatMap(i => remaining.filter(j => i < j && chars[i] !== chars[j]).map(j => [i, j]));
      if (!candidates.length) return puzzleFallback(id, answers, solution, par);
      const [i, j] = candidates[random(candidates.length)];
      remaining.splice(remaining.indexOf(i), 1);
      remaining.splice(remaining.indexOf(j), 1);
      state = swap(state, i, j);
    }
    return { id, answers, solution, par, start: state };
  }

  function puzzleFallback(id, answers, solution, par) {
    const slots = solution.split('').flatMap((letter, i) => letter === '#' ? [] : [i]);
    slots.sort((a, b) => solution[a].localeCompare(solution[b]));
    let start = solution;
    for (let n = 0; n < par; n++) start = swap(start, slots[n], slots[n + 10]);
    return { id, answers, solution, par, start };
  }

  // Exact reciprocal pairs first. A longer cycle can always be shortened
  // by returning one of its letters to a correct position.
  function hint(solution, state) {
    const free = loose(solution, state);
    let partial = null;
    for (const i of free) {
      for (const j of free) {
        if (state[j] !== solution[i]) continue;
        if (state[i] === solution[j]) return [i, j];
        partial ??= [i, j];
      }
    }
    return partial;
  }
  const api = { runs, numbers, words, archive, puzzle, swap, loose, hint, count: editions.length };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Press = api;
})(globalThis);
