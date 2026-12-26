# Maze Lab

Make a maze, watch it being built, see the shortest way out, then play it yourself or print it for the kids. Four classic generation algorithms give mazes with very different personalities.

**Live demo:** https://itsmefaijas.github.io/maze-lab/

## Features

- Depth-first backtracker, Prim's, Kruskal's and binary-tree generators, from 10×8 to 60×40
- Animated building and breadth-first solving with the shortest route drawn
- Play with arrow keys or WASD, swipe on a phone, or tap the on-screen arrows; moves and time are compared with the shortest route
- Save as PNG or print (controls are hidden on paper)
- Every maze is "perfect": one route between any two cells, checked by the tests

## Use the library

```js
const Maze = require('./maze.js');
const m = Maze.generate('prim', 20, 14, 42);
Maze.solve(m, 0, 20 * 14 - 1); // cell indexes of the shortest route
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas Thacharakkal
