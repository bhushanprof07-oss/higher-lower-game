/* game.c - all game logic. Compiled to WebAssembly, so no standard library. */

/* Makes a function callable from JavaScript */
#ifdef __wasm__
#define EXPORT(name) __attribute__((export_name(name)))
#else
#define EXPORT(name)
#endif

/* Values returned to JavaScript */
#define INVALID -1
#define CORRECT  0
#define HIGHER   1   /* secret is higher than the guess */
#define LOWER    2   /* secret is lower than the guess  */

/* One separate game for each of the four ranges */
static const int MINIMUM[4] = {1, 1, 1000, 1};
static const int MAXIMUM[4] = {100, 1000, 2000, 3000};

static int secret[4];
static int attempts[4];
static int lastResult[4];
static int active[4];      /* 1 while a game is unfinished */

static unsigned int randomState = 1;

/* Called once by JavaScript so each visit gets different numbers */
EXPORT("seedRandom") void seedRandom(unsigned int seed) {
    if (seed != 0) randomState = seed;   /* xorshift cannot start at 0 */
}

/* "xorshift": a tiny random number generator (rand() is not available) */
static unsigned int nextRandom(void) {
    randomState ^= randomState << 13;
    randomState ^= randomState >> 17;
    randomState ^= randomState << 5;
    return randomState;
}

EXPORT("newGame") void newGame(int g) {
    int size = MAXIMUM[g] - MINIMUM[g] + 1;
    secret[g] = MINIMUM[g] + (int)(nextRandom() % size);
    attempts[g] = 0;
    lastResult[g] = INVALID;
    active[g] = 1;
}

EXPORT("makeGuess") int makeGuess(int g, int guess) {
    /* Rejected guesses return early, so they are never counted */
    if (!active[g] || guess < MINIMUM[g] || guess > MAXIMUM[g]) return INVALID;

    attempts[g]++;

    if (guess < secret[g])      lastResult[g] = HIGHER;
    else if (guess > secret[g]) lastResult[g] = LOWER;
    else {
        lastResult[g] = CORRECT;
        active[g] = 0;
    }
    return lastResult[g];
}

/* Small "getter" functions. There is deliberately none for the secret. */
EXPORT("getMin")        int getMin(int g)        { return MINIMUM[g]; }
EXPORT("getMax")        int getMax(int g)        { return MAXIMUM[g]; }
EXPORT("getAttempts")   int getAttempts(int g)   { return attempts[g]; }
EXPORT("getLastResult") int getLastResult(int g) { return lastResult[g]; }
EXPORT("isActive")      int isActive(int g)      { return active[g]; }
