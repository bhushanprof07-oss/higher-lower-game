/* game.js - handles the page. All game decisions are made in game.c. */

// Same numbers as the #defines in game.c
const CORRECT = 0, HIGHER = 1, LOWER = 2;

let wasm;             // the C functions, available after loading
let currentGame = 0;  // which range is being played (0 to 3)

const byId = (id) => document.getElementById(id);

async function loadGame() {
  try {
    const response = await fetch("game.wasm");   // relative path
    if (!response.ok) throw new Error("game.wasm not found");
    const bytes = await response.arrayBuffer();
    const result = await WebAssembly.instantiate(bytes);
    wasm = result.instance.exports;

    // Give C a random starting point
    wasm.seedRandom(crypto.getRandomValues(new Uint32Array(1))[0]);

    document.querySelectorAll(".card").forEach((card) => (card.disabled = false));
    byId("loadStatus").textContent = "";
  } catch (error) {
    byId("loadStatus").textContent = "Could not load game.wasm. See the README.";
    console.error(error);
  }
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => (s.hidden = s.id !== id));
}

// Draw the game screen using the values stored in C
function showGame() {
  const result = wasm.getLastResult(currentGame);
  byId("rangeTitle").textContent =
    `Guess a number from ${wasm.getMin(currentGame)} to ${wasm.getMax(currentGame)}`;
  byId("feedback").textContent =
    result === HIGHER ? "HIGHER" : result === LOWER ? "LOWER" : "";
  byId("counter").textContent = wasm.getAttempts(currentGame);
  byId("error").textContent = "";
  byId("guessInput").value = "";
  showScreen("game");
  byId("guessInput").focus();
}

function handleGuess(event) {
  event.preventDefault();   // stop the form reloading the page
  const input = byId("guessInput");
  const text = input.value.trim();

  // Only whole numbers (C would silently cut 5.7 down to 5).
  // The length limit stops huge numbers overflowing a C int.
  const isWholeNumber = /^[0-9]{1,6}$/.test(text);
  const result = isWholeNumber ? wasm.makeGuess(currentGame, Number(text)) : -1;

  if (result === CORRECT) {
    byId("total").textContent = wasm.getAttempts(currentGame);
    showScreen("win");
  } else if (result === HIGHER || result === LOWER) {
    showGame();
  } else {
    byId("error").textContent =
      `Enter a whole number from ${wasm.getMin(currentGame)} to ${wasm.getMax(currentGame)}.`;
    input.select();
  }
}

document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("click", () => {
    currentGame = Number(card.dataset.game);
    // An unfinished game is resumed; otherwise start a new one
    if (!wasm.isActive(currentGame)) wasm.newGame(currentGame);
    showGame();
  });
});

document.querySelectorAll(".menuButton").forEach((button) => {
  button.addEventListener("click", () => showScreen("welcome"));
});

byId("playAgain").addEventListener("click", () => {
  wasm.newGame(currentGame);   // same range, new secret, counter reset
  showGame();
});

byId("guessForm").addEventListener("submit", handleGuess);

loadGame();
