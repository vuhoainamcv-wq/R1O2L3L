// src/boardGenerator.js
// Symbols: 'R' (Rock), 'P' (Paper), 'S' (Scissors)

function shuffleInPlace(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

function hasThreeConsecutiveInRowOrCol(grid) {
  const n = grid.length;

  // rows
  for (let r = 0; r < n; r++) {
    let streak = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === grid[r][c - 1]) streak++;
      else streak = 1;
      if (streak >= 3) return true;
    }
  }

  // cols
  for (let c = 0; c < n; c++) {
    let streak = 1;
    for (let r = 1; r < n; r++) {
      if (grid[r][c] === grid[r - 1][c]) streak++;
      else streak = 1;
      if (streak >= 3) return true;
    }
  }

  return false;
}

export function generateBoard9x9No3InLine(maxAttempts = 5000) {
  const N = 9;
  const total = N * N; // 81
  const each = total / 3; // 27

  const bag = [];
  for (let i = 0; i < each; i++) bag.push("R");
  for (let i = 0; i < each; i++) bag.push("P");
  for (let i = 0; i < each; i++) bag.push("S");

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const arr = bag.slice();
    shuffleInPlace(arr);

    // fill grid
    const grid = Array.from({ length: N }, () => Array(N).fill(null));
    let k = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        grid[r][c] = arr[k++];
      }
    }

    if (!hasThreeConsecutiveInRowOrCol(grid)) {
      return { grid, attempts: attempt };
    }
  }

  throw new Error(
    `Failed to generate board within ${maxAttempts} attempts. Increase maxAttempts.`
  );
}
