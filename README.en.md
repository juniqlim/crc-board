# crc-board

[한국어](README.md)

A [CRC card](http://c2.com/doc/oopsla89/paper.html) board shared by people and coding agents.
People move cards around in the browser, agents edit a text file, and both work on the same `crc.md`.

- Cards hold only a name, responsibilities, and collaborators
- Place 4x6 index cards freely on a board and zoom from 50% to 200%
- The whole board, positions included, is one Markdown file, so it diffs well in git
- No dependencies: just Node.js

## Usage

```bash
git clone https://github.com/juniqlim/crc-board.git
cd crc-board
npm start                    # opens ./crc.md at http://127.0.0.1:4747
npm start -- /path/to/crc.md # use another file
PORT=5000 npm start          # use another port
```

Drag a card to move it and click its text to edit. Changes are saved when you click outside the card.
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

Tell your agent something like this:

> Design the checkout feature as CRC cards in `crc.md`. Follow the file format in the README,
> place collaborating cards close together, and re-read the file right before editing it.

File changes show up in the browser within about a second.
If a person and an agent edit the same card at the same time, the last save wins.

## Test

```bash
npm test
```
