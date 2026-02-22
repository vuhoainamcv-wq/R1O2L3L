// src/dice.js
// Each face is an object: { sym: 'R'|'P'|'S', col: 'G'|'Y'|'D' }  (D = red)
// Opposites must have different sym: (top-bottom), (left-right), (front-back)
// Colors: 2 of each (G,Y,D) assigned randomly to the 6 faces

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function makeBag2EachSyms() {
  return ["R", "R", "P", "P", "S", "S"];
}

function makeBag2EachCols() {
  return ["G", "G", "Y", "Y", "D", "D"]; // D = red
}

export class Dice {
  constructor(faces) {
    this.top = faces.top;       // {sym,col}
    this.bottom = faces.bottom;
    this.left = faces.left;
    this.right = faces.right;
    this.front = faces.front;   // toward "w"
    this.back = faces.back;     // toward "s"
  }

  static randomValid() {
    // brute force until opposites have different sym
    for (let attempt = 1; attempt <= 20000; attempt++) {
      const syms = makeBag2EachSyms();
      shuffleInPlace(syms);

      // assign in fixed order to positions
      const topSym = syms[0];
      const bottomSym = syms[1];
      const leftSym = syms[2];
      const rightSym = syms[3];
      const frontSym = syms[4];
      const backSym = syms[5];

      // constraint: opposites different sym
      if (topSym === bottomSym) continue;
      if (leftSym === rightSym) continue;
      if (frontSym === backSym) continue;

      // colors: 2 each, random assign independent of sym
      const cols = makeBag2EachCols();
      shuffleInPlace(cols);

      const faces = {
        top: { sym: topSym, col: cols[0] },
        bottom: { sym: bottomSym, col: cols[1] },
        left: { sym: leftSym, col: cols[2] },
        right: { sym: rightSym, col: cols[3] },
        front: { sym: frontSym, col: cols[4] },
        back: { sym: backSym, col: cols[5] },
      };

      return new Dice(faces);
    }

    throw new Error("Failed to generate valid dice (opposites different) after many attempts.");
  }

  roll(key) {
    // rotate face objects (keep sym+col together)
    const top = this.top;
    const bottom = this.bottom;
    const left = this.left;
    const right = this.right;
    const front = this.front;
    const back = this.back;

    if (key === "w") {
      // up: front -> top, bottom -> front, back -> bottom, top -> back
      this.top = front;
      this.front = bottom;
      this.bottom = back;
      this.back = top;
    } else if (key === "s") {
      // down: back -> top, bottom -> back, front -> bottom, top -> front
      this.top = back;
      this.back = bottom;
      this.bottom = front;
      this.front = top;
    } else if (key === "a") {
      // left
      this.top = right;
      this.right = bottom;
      this.bottom = left;
      this.left = top;
    } else if (key === "d") {
      // right
      this.top = left;
      this.left = bottom;
      this.bottom = right;
      this.right = top;
    }
  }
}