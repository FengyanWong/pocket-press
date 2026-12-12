(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const p = window.Press;
  const pad = i => String(i).padStart(2, '0');
  const today = () => 'D' + new Date().toISOString().slice(0, 10);
  const random = () => 'X' + (1 + Math.floor(Math.random() * 99999));
  const ids = Array.from({ length:p.count }, (_, i) => String(i + 1));
  const sheet = $('sheet');
  const cache = new Map();
  let puzzle, id, history, state, selection, focusLine, pair, timer;
  const tiles = [];
  const clues = [];
  const isIssue = value => ids.includes(value);
  const daily = () => id.startsWith('D');

  function read(key) {
    if (cache.has(key)) return cache.get(key);
    try { return JSON.parse(localStorage.getItem('pocket-press:v1:' + key)); }
    catch { return null; }
  }

  function save(key, value) {
    cache.set(key, value);
    try { localStorage.setItem('pocket-press:v1:' + key, JSON.stringify(value)); }
    catch { /* Per-tab progress is retained in memory. */ }
  }
  function best(key) {
    const n = read('best/' + key);
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }
  function label() {
    if (daily()) return new Date(id.slice(1)).toLocaleDateString('en-GB', { timeZone:'UTC', dateStyle:'medium' });
    return isIssue(id) ? 'Edition № ' + pad(id) : 'Extra № ' + id.slice(1);
  }

  function clear() {
    selection = focusLine = pair = null;
    clearTimeout(timer);
  }
  function load(next) {
    sheet.close();
    clear();
    id = String(next);
    save('last', id);
    puzzle = p.puzzle(id);
    history = [puzzle.start];
    const old = read(id);
    if (Array.isArray(old) && old[0] === puzzle.start && old.every(step =>
        typeof step === 'string' && step.split('').sort().join('') === puzzle.start.split('').sort().join('') &&
        [6,8,16,18].every(i => step[i] === '#'))) history = old;
    state = history.at(-1);
    $('edition').textContent = label();
    $('par').textContent = puzzle.par;
    $('daily').setAttribute('aria-current', String(daily()));
    document.title = 'Pocket Press · ' + label();
    clues.forEach((el, i) => el.querySelector('.label').textContent = p.words[puzzle.answers[i]]);
    render();
    window.scrollTo(0, 0);
  }
  function render() {
    const solved = state === puzzle.solution;
    $('swaps').textContent = history.length - 1;
    $('undo').disabled = $('reset').disabled = history.length === 1;
    $('hint').textContent = solved ? 'Results' : pair ? 'Swap pair' : 'Hint';
    tiles.forEach((tile, i) => {
      const fixed = state[i] === puzzle.solution[i];
      const active = focusLine !== null ? p.runs[focusLine].includes(i) :
        selection !== null && p.runs.some(line => line.includes(i) && line.includes(selection));
      tile.className = 'tile' + (fixed ? ' fixed' : '') + (selection === i ? ' selected' : '') +
        (active ? ' line' : '') + (pair?.includes(i) ? ' hinted' : '');
      tile.querySelector('span').textContent = state[i];
      tile.setAttribute('aria-label', state[i] + ', row ' + (1 + Math.floor(i / 5)) +
        ', column ' + (1 + i % 5) + (fixed ? ', fixed' : pair?.includes(i) ? ', suggested' : ', loose'));
      tile.setAttribute('aria-pressed', String(selection === i));
      tile.tabIndex = fixed ? -1 : 0;
    });
    clues.forEach((clue, n) => {
      const done = p.runs[n].every(i => state[i] === puzzle.solution[i]);
      const on = n === focusLine || p.runs[n].includes(selection);
      clue.classList.toggle('on', on);
      clue.classList.toggle('done', done);
      clue.querySelector('.tick').textContent = done ? '✓' : '';
    });
    $('message').innerHTML = solved ? '<strong>Ready for print!</strong> All six words are in place.' :
      pair ? 'Swap the <strong>two marked letters</strong> to put type back in place.' :
      selection !== null ? '<strong>' + state[selection] + ' selected.</strong> Pick another red letter to swap, or tap again to cancel.' :
      focusLine !== null ? '<strong>' + p.numbers[focusLine] + (focusLine < 3 ? ' Across' : ' Down') +
        '</strong> · ' + p.words[puzzle.answers[focusLine]] :
      'Swap the <strong>red letters</strong> to solve six words. Correct letters lock in ink.';
    $('score').textContent = ids.filter(best).length + ' / ' + ids.length;
    $('trail').innerHTML = ids.map(n => '<button class="stop' + (best(n) ? ' done' : '') +
      '" data-issue="' + n + '" aria-current="' + (n === id) + '" aria-label="Edition ' + n +
      (best(n) ? ', best ' + best(n) : '') + '">' + (best(n) && n !== id ? '✓' : pad(n)) + '</button>').join('');
  }
  function swap(a, b) {
    clear();
    if (state[a] !== state[b]) {
      state = p.swap(state, a, b);
      history.push(state);
      save(id, history);
    }
    if (state === puzzle.solution) {
      save('best/' + id, Math.min(best(id) || Infinity, history.length - 1));
      timer = setTimeout(result, 550);
    }
    render();
  }
  function tap(i) {
    if (state === puzzle.solution) return result();
    if (state[i] === puzzle.solution[i]) return;
    if (selection !== null && selection !== i) return swap(selection, i);
    const was = selection;
    clear();
    if (was !== i) selection = i;
    render();
  }
  function modal(title, content) {
    clearTimeout(timer);
    $('inner').innerHTML = '<button data-action="close" class="close" aria-label="Close">×</button>' +
      '<h2 tabindex="-1" id="heading">' + title + '</h2>' + content;
    if (!sheet.open) sheet.showModal();
    $('heading').focus();
  }
  const button = (action, title, secondary) => '<button class="' + (secondary ? 'outline' : 'ink') +
    '" data-action="' + action + '">' + title + '</button>';
  function result() {
    const moves = history.length - 1;
    modal(moves === puzzle.par ? 'Perfect print!' : 'In print!', '<img class="won" src="swift.svg" alt="">' +
      '<p><strong>' + label() + '</strong> has gone to press in ' + moves + ' swaps. Par ' + puzzle.par +
      ' · Best ' + best(id) + '</p><div class="actions">' + (isIssue(id) && Number(id) < p.count ?
        button('next', 'Next edition') : button('random', 'New extra')) +
      button('restart', 'Replay', true) + button('close', 'View', true) + '</div>');
  }
  function book() {
    modal('Editions', '<div class="editions">' + ids.map(n =>
      '<button data-issue="' + n + '" class="' + (best(n) ? 'done' : '') + '">№ ' + pad(n) +
      '<small>' + (best(n) ? '✓ Best ' + best(n) : 'Par ' + p.puzzle(n).par) + '</small></button>').join('') +
      '</div><div class="extras">' + button('daily', 'Daily') + button('random', 'Random extra', true) +
      '</div><label for="number">Play an extra by number</label><form><input id="number" type="number" ' +
      'min="1" max="99999" required placeholder="1–99999"><button class="ink">Play</button></form>');
  }
  function undo() {
    clear();
    if (history.length > 1) history.pop();
    state = history.at(-1);
    save(id, history);
    render();
  }
  function hint() {
    if (state === puzzle.solution) return result();
    if (pair) return swap(...pair);
    clear();
    pair = p.hint(puzzle.solution, state);
    render();
  }
  const actions = {
    book, hint, undo,
    daily: () => load(today()),
    random: () => load(random()),
    next: () => load(Number(id) + 1),
    close: () => sheet.close(),
    reset: () => modal('Reset edition?', '<p>Start this crossword over. Your best score will be kept.</p>' +
      '<div class="actions">' + button('restart', 'Reset edition') + button('close', 'Cancel', true) + '</div>'),
    restart: () => { save(id, null); load(id); },
    help: () => modal('How to play', '<p>The typesetter mixed up six five-letter answers. Choose a clue to highlight its row or column.</p>' +
      '<p>Select two red letters to swap them. Letters in the right place turn dark and lock. Solve all six clues to send the edition to print.</p>' +
      '<p>Par is the fewest swaps from the start. A hint marks a useful pair. Undo is free.</p>' +
      '<p>Use arrows between loose tiles, Enter or Space to select, Escape to clear and Z to undo. A new daily edition arrives at midnight UTC.</p>' +
      button('close', 'Back to the desk'))
  };
  for (let i = 0; i < 25; i++) {
    if ([6, 8, 16, 18].includes(i)) {
      $('grid').insertAdjacentHTML('beforeend', '<div class="blank" aria-hidden="true"><span>✦</span></div>');
      continue;
    }
    const cell = document.createElement('button');
    const number = [0, 2, 4, 10, 20].indexOf(i) + 1;
    cell.innerHTML = (number ? '<small>' + number + '</small>' : '') + '<span></span>';
    cell.addEventListener('click', () => tap(i));
    cell.addEventListener('keydown', e => {
      const d = { ArrowDown:5, ArrowUp:-5, ArrowLeft:-1, ArrowRight:1 }[e.key];
      if (!d) return;
      e.preventDefault();
      // Favour the same row or column, then the nearest loose letter
      // in the requested direction when only scattered letters remain.
      const horizontal = Math.abs(d) === 1;
      let target = null, bestDistance = Infinity;
      for (const j of p.loose(puzzle.solution, state)) {
        const dx = j % 5 - i % 5;
        const dy = Math.floor(j / 5) - Math.floor(i / 5);
        const forward = Math.sign(d) * (horizontal ? dx : dy);
        const distance = forward + 5 * Math.abs(horizontal ? dy : dx);
        if (forward > 0 && distance < bestDistance) {
          bestDistance = distance;
          target = tiles[j];
        }
      }
      target?.focus();
    });
    $('grid').append(cell);
    tiles[i] = cell;
  }
  p.runs.forEach((run, n) => {
    const clue = document.createElement('button');
    clue.className = 'clue';
    clue.innerHTML = '<span class="num">' + p.numbers[n] + '</span><span class="label"></span><span class="tick"></span>';
    clue.addEventListener('click', () => {
      const was = focusLine;
      clear();
      if (n !== was) focusLine = n;
      render();
    });
    $(n < 3 ? 'across' : 'down').append(clue);
    clues.push(clue);
  });
  document.addEventListener('click', e => {
    const node = e.target.closest('button');
    if (node?.dataset.issue) load(node.dataset.issue);
    else if (node?.dataset.action) actions[node.dataset.action]();
    else if (e.target === sheet) sheet.close();
  });
  document.addEventListener('keydown', e => {
    if (sheet.open || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
    if (e.key.toLowerCase() === 'z') undo();
    if (e.key === 'Escape') { clear(); render(); }
  });
  sheet.addEventListener('submit', e => {
    e.preventDefault();
    load('X' + Number($('number').value));
  });
  if (location.pathname.includes('/games/pocket-press/')) $('home').hidden = false;
  const last = read('last');
  load(isIssue(last) || /^X[1-9]\d{0,4}$/.test(last) ? last : last?.startsWith?.('D') ? today() : '1');
})();
