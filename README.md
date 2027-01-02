# Maze Lab

Make a maze, watch it being built, see the shortest way out, then play it yourself or print it for the kids. Seven generation algorithms give mazes with very different personalities.

**Live demo:** https://itsmefaijas.github.io/maze-lab/

## Features

- Depth-first backtracker, Prim's, Kruskal's, binary tree, sidewinder, hunt and kill, and Wilson's (every maze equally likely), from 10×8 to 60×40
- Add loops by knocking out dead ends, from 0 to 100%
- Type a seed to get the same maze again, or copy a link that opens the exact maze
- A difficulty score from the route length, its turns and the dead ends
- Solve by shortest route or by keeping a hand on the wall, and see why the wall walk can fail once there are loops
- Fog mode shows only the passages near you, a live clock, hints, and your best time per size
- Animated building and breadth-first solving with the shortest route drawn
- Play with arrow keys or WASD, swipe on a phone, or tap the on-screen arrows; moves and time are compared with the shortest route
- Save as PNG or print (controls are hidden on paper), or print four mazes on one page with an answer page
- Without loops every maze is "perfect": one route between any two cells, checked by the tests

## Use the library

```js
const Maze = require('./maze.js');
const m = Maze.generate('prim', 20, 14, 42);
Maze.solve(m, 0, 20 * 14 - 1); // cell indexes of the shortest route
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
