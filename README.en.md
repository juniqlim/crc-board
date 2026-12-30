# crc-board

[한국어](README.md)

A [CRC card](http://c2.com/doc/oopsla89/paper.html) board shared by people and coding agents.
People move cards around in the browser, agents edit a text file, and both work on the same `crc.md`.

- Cards hold only a name, responsibilities, and collaborators
- Place 4x6 index cards freely on a board and zoom from 50% to 200%
- The whole board, positions included, is one Markdown file, so it diffs well in git
- No dependencies: just Node.js

## Usage

**On the web:** https://crc.juniq.im starts with an empty temporary board right away. Nothing is ever sent to a server.

**Locally:** starts with the files you name already open. After that it works exactly like the web version.

```bash
npx github:juniqlim/crc-board                 # opens ./crc.md at http://127.0.0.1:4747
npx github:juniqlim/crc-board now.md next.md  # compares files side by side
```

If port 4747 is taken, the next free one is used. You can also set it yourself with `PORT=5000`.
The local server has no login, so do not expose it to the internet.

Drag a card to move it and click its text to edit. Changes are saved when you click outside the card.
Drag an empty part of the board to pan, and zoom with the slider or a trackpad pinch.

- **가져오기 (import):** links a `md` file to the board. Edits go straight to that file, and an agent's changes to it show up within about a second. Pick several to open them side by side.
- **내보내기 (export):** saves a temporary board as a `md` file and links it. If the board is already linked to a file, it only saves a copy.
- **+ 분할 / 닫기 (split / close):** opens another temporary board alongside, or closes just that board. Drag the divider to change the widths.

Cards on a temporary board stay in that browser only.
Linking files needs Chrome or Edge. In other browsers, import copies into a temporary board and export downloads a file.

The `crc.md` in this repository is a made-up order example.

## File format

```md
## Order @24,24
- Knows its order lines
- Calculates the total

협력자: OrderLine, Payment

## OrderLine
- Calculates the subtotal
```

- `## Name @x,y` starts a card. The position is in pixels from the top left, and a card is 300x200.
  Without a position, the card goes to a free spot.
- `- ` lines are responsibilities.
- `협력자:` ("collaborators" in Korean) lists collaborators separated by commas. The keyword is currently Korean only, as is the UI.
- Names must be unique. Any other line, such as a note or a `#` title, is an error, and the browser cannot save until it is fixed.

## Working with an agent

Install the [`crc` skill](skills/crc/SKILL.md) (written in Korean) and you can ask for things like
"turn the tab code into CRC cards, both current and future". For Claude Code:

```bash
git clone https://github.com/juniqlim/crc-board.git
ln -s "$PWD/crc-board/skills/crc" ~/.claude/skills/crc
```

Or ask directly, without the skill:

> Design the checkout feature as CRC cards in `crc.md`. Follow the file format in the README,
> place collaborating cards close together, and re-read the file right before editing it.

File changes show up in the browser within about a second.
If a person and an agent edit the same card at the same time, the last save wins.

## Test

```bash
npm test
```
