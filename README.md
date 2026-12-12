# Pocket Press

A tiny newspaper crossword for an off-duty typesetter. Six answers share a five-by-five grid. Each red letter is in the wrong place.

## Play

Open [dist/index.html](dist/index.html) in a modern browser. Everything is bundled for offline play.

- Select a clue to see its row or column. Select two red letters to swap them. Correct letters lock in dark ink.
- Use the arrow keys between loose tiles, Enter or Space to select, Escape to clear a selection, and Z to undo.
- Aim for par, the fewest swaps needed to solve the original grid. Hint marks a useful pair. Press **Swap pair** to use it.
- Twelve numbered editions progress from three to nine swaps. Choose **Daily** for the current UTC edition or **Editions** to play a numbered extra from 1 to 99,999. A number always produces the same layout and scramble. Different numbers may share a layout.

The game saves your progress and best scores locally when browser storage is available.

## How it works

The engine indexes a bank of five-letter words by the first, third and fifth letters, then searches for triples whose crossings form three more distinct words. This produces 11,690 grids after excluding transposed duplicates. Each scramble exchanges disjoint pairs of different letters, so solving two misplaced letters per move is always possible.

Run `node verify.cjs` with Node.js 18 or newer to check all crossword layouts, replay every numbered edition and test hints and par on 1,024 extras and a daily puzzle. No package install is required.

The local Fraunces and DM Sans fonts include their SIL Open Font License files in `dist/assets`.

Part of [Pocket Arcade](https://github.com/FengyanWong/pocket-arcade). [Browse the GitHub topic](https://github.com/topics/fengyanwong-arcade).
