export type LetterStatus = "correct" | "present" | "absent";

export interface LetterResult {
  letter: string;
  status: LetterStatus;
}

export interface Guess {
  id: string;
  playerId: string;
  playerName: string;
  word: string;
  result: LetterResult[];
  createdAt: string;
}

export interface Player {
  id: string;
  name: string;
  turnOrder: number;
}

export type GameStatus = "waiting" | "active" | "finished";

export interface Game {
  id: string;
  word: string;
  status: GameStatus;
  currentPlayerIndex: number;
  players: Player[];
  guesses: Guess[];
  maxPlayers: number;
  maxGuesses: number;
  winnerId?: string;
  winnerName?: string;
  createdAt: string;
}

// In-memory store — anchored on global so it survives Next.js hot reloads
// and is shared across all route handler module instances in dev mode.
declare global {
  // eslint-disable-next-line no-var
  var __squadle_games: Map<string, Game> | undefined;
  // eslint-disable-next-line no-var
  var __squadle_subs: Map<string, Set<(data: Game) => void>> | undefined;
}

const games: Map<string, Game> =
  global.__squadle_games ?? (global.__squadle_games = new Map());

const subscribers: Map<string, Set<(data: Game) => void>> =
  global.__squadle_subs ?? (global.__squadle_subs = new Map());

export function getGame(id: string): Game | undefined {
  return games.get(id);
}

export function createGame(id: string, word: string): Game {
  const game: Game = {
    id,
    word,
    status: "waiting",
    currentPlayerIndex: 0,
    players: [],
    guesses: [],
    maxPlayers: 4,
    maxGuesses: 6,
    createdAt: new Date().toISOString(),
  };
  games.set(id, game);
  return game;
}

export function addPlayer(gameId: string, player: Player): Game | null {
  const game = games.get(gameId);
  if (!game) return null;
  game.players.push(player);
  notifySubscribers(gameId);
  return game;
}

export function startGame(gameId: string): Game | null {
  const game = games.get(gameId);
  if (!game || game.status !== "waiting") return null;
  game.status = "active";
  notifySubscribers(gameId);
  return game;
}

export function addGuess(gameId: string, guess: Guess): Game | null {
  const game = games.get(gameId);
  if (!game || game.status !== "active") return null;

  game.guesses.push(guess);

  const isCorrect = guess.result.every((r) => r.status === "correct");
  const isLastGuess = game.guesses.length >= game.maxGuesses * game.players.length;

  if (isCorrect) {
    game.status = "finished";
    game.winnerId = guess.playerId;
    game.winnerName = guess.playerName;
  } else if (isLastGuess) {
    game.status = "finished";
  } else {
    // Advance to next player
    game.currentPlayerIndex =
      (game.currentPlayerIndex + 1) % game.players.length;
  }

  notifySubscribers(gameId);
  return game;
}

export function subscribe(
  gameId: string,
  callback: (data: Game) => void
): () => void {
  if (!subscribers.has(gameId)) {
    subscribers.set(gameId, new Set());
  }
  subscribers.get(gameId)!.add(callback);
  return () => {
    subscribers.get(gameId)?.delete(callback);
  };
}

function notifySubscribers(gameId: string) {
  const game = games.get(gameId);
  if (!game) return;
  subscribers.get(gameId)?.forEach((cb) => cb(game));
}

export function evaluateGuess(guess: string, word: string): LetterResult[] {
  const result: LetterResult[] = Array(5).fill(null).map((_, i) => ({
    letter: guess[i],
    status: "absent" as LetterStatus,
  }));

  const wordLetters = word.split("");
  const guessLetters = guess.split("");

  // First pass: mark correct letters
  const remainingWord: (string | null)[] = [...wordLetters];
  for (let i = 0; i < 5; i++) {
    if (guessLetters[i] === wordLetters[i]) {
      result[i].status = "correct";
      remainingWord[i] = null;
    }
  }

  // Second pass: mark present letters
  for (let i = 0; i < 5; i++) {
    if (result[i].status === "correct") continue;
    const idx = remainingWord.indexOf(guessLetters[i]);
    if (idx !== -1) {
      result[i].status = "present";
      remainingWord[idx] = null;
    }
  }

  return result;
}
