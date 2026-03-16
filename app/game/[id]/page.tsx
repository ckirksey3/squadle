"use client";

import { useState, useEffect, useRef, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import type { Game, LetterResult } from "@/lib/store";

// ─── Tile ────────────────────────────────────────────────────────────────────

function Tile({
  letter,
  status,
  revealed,
  delay = 0,
}: {
  letter?: string;
  status?: LetterResult["status"];
  revealed?: boolean;
  delay?: number;
}) {
  const base =
    "w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center font-black text-xl sm:text-2xl rounded border-2 select-none transition-all duration-300";

  const colorMap: Record<string, string> = {
    correct: "bg-green-600 border-green-600 text-white",
    present: "bg-yellow-500 border-yellow-500 text-white",
    absent: "bg-gray-700 border-gray-700 text-white",
  };

  const tileStyle = revealed && status
    ? colorMap[status]
    : letter
    ? "bg-transparent border-gray-500 text-white"
    : "bg-transparent border-gray-700 text-transparent";

  return (
    <div
      className={`${base} ${tileStyle}`}
      style={revealed ? { animationDelay: `${delay}ms` } : undefined}
    >
      {letter || ""}
    </div>
  );
}

// ─── Guess Row ────────────────────────────────────────────────────────────────

function GuessRow({
  guess,
  playerName,
  playerColor,
}: {
  guess: { word: string; result: LetterResult[]; playerName: string } | null;
  playerName?: string;
  playerColor?: string;
}) {
  if (!guess) {
    return (
      <div className="flex gap-1.5 justify-center">
        {Array(5).fill(null).map((_, i) => <Tile key={i} />)}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {playerName && (
        <p className={`text-xs font-semibold ${playerColor || "text-gray-400"} text-center`}>
          {guess.playerName}
        </p>
      )}
      <div className="flex gap-1.5 justify-center">
        {guess.result.map((r, i) => (
          <Tile key={i} letter={r.letter} status={r.status} revealed delay={i * 80} />
        ))}
      </div>
    </div>
  );
}

// ─── Keyboard ─────────────────────────────────────────────────────────────────

const KB_ROWS = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "⌫"],
];

function Keyboard({
  onKey,
  letterStates,
  disabled,
}: {
  onKey: (k: string) => void;
  letterStates: Record<string, LetterResult["status"]>;
  disabled: boolean;
}) {
  const colorMap: Record<string, string> = {
    correct: "bg-green-600 text-white border-green-600",
    present: "bg-yellow-500 text-white border-yellow-500",
    absent: "bg-gray-900 text-gray-600 border-gray-900",
  };

  return (
    <div className="space-y-1.5">
      {KB_ROWS.map((row, ri) => (
        <div key={ri} className="flex gap-1 justify-center">
          {row.map((key) => {
            const state = letterStates[key];
            const isWide = key === "ENTER" || key === "⌫";
            return (
              <button
                key={key}
                onClick={() => onKey(key)}
                disabled={disabled}
                className={`
                  ${isWide ? "px-2 sm:px-3 text-xs sm:text-sm min-w-[48px] sm:min-w-[56px]" : "w-8 sm:w-10 text-sm sm:text-base"}
                  h-12 sm:h-14 rounded font-bold border transition
                  ${state ? colorMap[state] : "bg-gray-800 text-white border-gray-700 hover:bg-gray-700"}
                  disabled:opacity-50 disabled:cursor-not-allowed
                `}
              >
                {key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Player Badge ─────────────────────────────────────────────────────────────

const PLAYER_COLORS = [
  "text-blue-400",
  "text-pink-400",
  "text-orange-400",
  "text-purple-400",
];

const PLAYER_BG = [
  "bg-blue-500",
  "bg-pink-500",
  "bg-orange-500",
  "bg-purple-500",
];

function PlayerBadge({
  name,
  index,
  isActive,
  isYou,
}: {
  name: string;
  index: number;
  isActive: boolean;
  isYou: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition
        ${isActive
          ? `border-white bg-gray-800 text-white`
          : "border-gray-700 text-gray-500"}`}
    >
      <div
        className={`w-2 h-2 rounded-full ${isActive ? PLAYER_BG[index % 4] : "bg-gray-600"}`}
      />
      <span className="text-sm font-medium">
        {name}
        {isYou && <span className="text-xs text-gray-400 ml-1">(you)</span>}
      </span>
    </div>
  );
}

// ─── Join Screen ──────────────────────────────────────────────────────────────

function JoinScreen({
  gameId,
  game,
  onJoined,
}: {
  gameId: string;
  game: Game;
  onJoined: (playerId: string) => void;
}) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/games/${gameId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to join");
      sessionStorage.setItem(`player_${gameId}`, data.playerId);
      onJoined(data.playerId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-4xl font-black">
            <span className="text-green-400">S</span>
            <span className="text-white">Q</span>
            <span className="text-yellow-400">U</span>
            <span className="text-green-400">A</span>
            <span className="text-white">D</span>
            <span className="text-yellow-400">L</span>
            <span className="text-green-400">E</span>
          </h1>
          <p className="text-gray-400">Join the game</p>
        </div>

        <div className="bg-gray-900 rounded-2xl p-5 space-y-2">
          <p className="text-sm text-gray-400">Players in lobby:</p>
          <div className="flex flex-wrap gap-2">
            {game.players.map((p, i) => (
              <span
                key={p.id}
                className={`text-sm font-medium px-2 py-1 rounded-full bg-gray-800 ${PLAYER_COLORS[i % 4]}`}
              >
                {p.name}
              </span>
            ))}
          </div>
          <p className="text-xs text-gray-600">
            {game.maxPlayers - game.players.length} spot(s) remaining
          </p>
        </div>

        <form onSubmit={handleJoin} className="space-y-4">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={20}
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={!name.trim() || loading}
            className="w-full bg-green-500 hover:bg-green-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-3 rounded-xl transition"
          >
            {loading ? "Joining..." : "Join Game"}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Main Game Page ───────────────────────────────────────────────────────────

export default function GamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: gameId } = use(params);
  const router = useRouter();

  const [game, setGame] = useState<Game | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [currentInput, setCurrentInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [inputShake, setInputShake] = useState(false);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Restore player identity
  useEffect(() => {
    const stored = sessionStorage.getItem(`player_${gameId}`);
    if (stored) setPlayerId(stored);
  }, [gameId]);

  // SSE connection for real-time updates
  useEffect(() => {
    function connect() {
      const es = new EventSource(`/api/games/${gameId}/events`);
      eventSourceRef.current = es;

      es.onmessage = (e) => {
        const data = JSON.parse(e.data) as Game;
        setGame(data);
      };

      es.onerror = () => {
        es.close();
        setTimeout(connect, 2000);
      };
    }

    connect();
    return () => eventSourceRef.current?.close();
  }, [gameId]);

  // Keep a ref to current game/player state for the keyboard handler
  const gameRef = useRef(game);
  const playerIdRef = useRef(playerId);
  const submittingRef = useRef(submitting);
  const currentInputRef = useRef(currentInput);
  useEffect(() => { gameRef.current = game; }, [game]);
  useEffect(() => { playerIdRef.current = playerId; }, [playerId]);
  useEffect(() => { submittingRef.current = submitting; }, [submitting]);
  useEffect(() => { currentInputRef.current = currentInput; }, [currentInput]);

  // Handle physical keyboard — registered once, reads live state via refs
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const g = gameRef.current;
      const pid = playerIdRef.current;
      if (!g || g.status !== "active") return;
      const currentPlayer = g.players[g.currentPlayerIndex];
      if (currentPlayer?.id !== pid) return;

      if (e.key === "Enter") {
        const input = currentInputRef.current;
        if (input.length === 5 && !submittingRef.current) {
          // Trigger submit by dispatching a custom event the component listens to
          window.dispatchEvent(new CustomEvent("wordly:submit"));
        }
      } else if (e.key === "Backspace") {
        setCurrentInput((prev) => prev.slice(0, -1));
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        setCurrentInput((prev) =>
          prev.length < 5 ? prev + e.key.toUpperCase() : prev
        );
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []); // register once

  // Listen for submit trigger
  useEffect(() => {
    function onSubmit() { handleSubmit(); }
    window.addEventListener("wordly:submit", onSubmit);
    return () => window.removeEventListener("wordly:submit", onSubmit);
  });

  const handleKey = useCallback((key: string) => {
    const g = gameRef.current;
    if (!g || g.status !== "active") return;
    if (key === "ENTER") {
      // Dispatch through the event system so handleSubmit uses the latest closure
      window.dispatchEvent(new CustomEvent("wordly:submit"));
    } else if (key === "⌫") {
      setCurrentInput((prev) => prev.slice(0, -1));
    } else {
      setCurrentInput((prev) =>
        prev.length < 5 ? prev + key : prev
      );
    }
  }, []);

  async function handleSubmit() {
    if (currentInput.length !== 5 || submitting) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/games/${gameId}/guess`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerId, word: currentInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid guess");
        setInputShake(true);
        setTimeout(() => setInputShake(false), 500);
      } else {
        setCurrentInput("");
      }
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStart() {
    await fetch(`/api/games/${gameId}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId }),
    });
  }

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // ── Derived state ─────────────────────────────────────────────────────────

  if (!game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 animate-pulse">Loading game...</div>
      </div>
    );
  }

  const isKnownPlayer = game.players.some((p) => p.id === playerId);
  const isHost = game.players[0]?.id === playerId;
  const currentPlayer = game.players[game.currentPlayerIndex];
  const isMyTurn = currentPlayer?.id === playerId;
  const myIndex = game.players.findIndex((p) => p.id === playerId);

  // Compute letter states for keyboard coloring
  const letterStates: Record<string, LetterResult["status"]> = {};
  const priority: Record<LetterResult["status"], number> = {
    correct: 3,
    present: 2,
    absent: 1,
  };
  for (const g of game.guesses) {
    for (const r of g.result) {
      const cur = letterStates[r.letter];
      if (!cur || priority[r.status] > priority[cur]) {
        letterStates[r.letter] = r.status;
      }
    }
  }

  // ── Join screen ───────────────────────────────────────────────────────────

  if (!isKnownPlayer && game.status === "waiting") {
    return (
      <JoinScreen
        gameId={gameId}
        game={game}
        onJoined={(id) => setPlayerId(id)}
      />
    );
  }

  // ── Waiting lobby ─────────────────────────────────────────────────────────

  if (game.status === "waiting") {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md space-y-6 text-center">
          <h1 className="text-5xl font-black">
            <span className="text-green-400">S</span>
            <span className="text-white">Q</span>
            <span className="text-yellow-400">U</span>
            <span className="text-green-400">A</span>
            <span className="text-white">D</span>
            <span className="text-yellow-400">L</span>
            <span className="text-green-400">E</span>
          </h1>

          <div className="bg-gray-900 rounded-2xl p-6 space-y-4">
            <p className="text-gray-400 font-medium">Waiting for players...</p>
            <div className="space-y-2">
              {game.players.map((p, i) => (
                <div key={p.id} className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${PLAYER_BG[i % 4]}`} />
                  <span className="font-medium">
                    {p.name}
                    {p.id === playerId && (
                      <span className="text-gray-500 text-sm ml-1">(you)</span>
                    )}
                    {i === 0 && (
                      <span className="text-gray-500 text-xs ml-1">host</span>
                    )}
                  </span>
                </div>
              ))}
              {Array(game.maxPlayers - game.players.length)
                .fill(null)
                .map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-gray-800 border border-dashed border-gray-600" />
                    <span className="text-gray-600 text-sm">Waiting...</span>
                  </div>
                ))}
            </div>
          </div>

          <button
            onClick={copyLink}
            className="w-full bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white py-3 rounded-xl transition font-medium"
          >
            {copied ? "✓ Link copied!" : "Copy invite link"}
          </button>

          {isHost && (
            <button
              onClick={handleStart}
              disabled={game.players.length < 1}
              className="w-full bg-green-500 hover:bg-green-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-3 rounded-xl transition"
            >
              Start Game ({game.players.length} player{game.players.length !== 1 ? "s" : ""})
            </button>
          )}
          {!isHost && (
            <p className="text-gray-600 text-sm">Waiting for host to start...</p>
          )}
        </div>
      </div>
    );
  }

  // ── Active / Finished game ────────────────────────────────────────────────

  const isFinished = game.status === "finished";
  const iWon = game.winnerId === playerId;

  return (
    <div className="min-h-screen flex flex-col items-center px-2 py-4 gap-4">
      {/* Header */}
      <div className="w-full max-w-lg flex items-center justify-between">
        <h1 className="text-2xl font-black">
          <span className="text-green-400">S</span>
          <span className="text-white">Q</span>
          <span className="text-yellow-400">U</span>
          <span className="text-green-400">A</span>
          <span className="text-white">D</span>
          <span className="text-yellow-400">L</span>
          <span className="text-green-400">E</span>
        </h1>

        <button
          onClick={copyLink}
          className="text-xs bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition"
        >
          {copied ? "✓ Copied!" : "Invite"}
        </button>
      </div>

      {/* Player turn bar */}
      <div className="w-full max-w-lg">
        <div className="flex gap-2 flex-wrap">
          {game.players.map((p, i) => (
            <PlayerBadge
              key={p.id}
              name={p.name}
              index={i}
              isActive={!isFinished && game.currentPlayerIndex === i}
              isYou={p.id === playerId}
            />
          ))}
        </div>
      </div>

      {/* Status message */}
      <div className="w-full max-w-lg text-center">
        {isFinished ? (
          <div className="space-y-1">
            {game.winnerId ? (
              <>
                <p className="text-2xl font-bold">
                  {iWon ? "🎉 You won!" : `${game.winnerName} wins!`}
                </p>
                <p className="text-gray-400 text-sm">
                  The word was <span className="text-white font-bold">{game.word}</span>
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl font-bold text-gray-300">Game over!</p>
                <p className="text-gray-400 text-sm">
                  The word was <span className="text-white font-bold">{game.word}</span>
                </p>
              </>
            )}
            <button
              onClick={() => router.push("/")}
              className="mt-2 bg-green-500 hover:bg-green-400 text-white font-bold px-6 py-2 rounded-xl transition text-sm"
            >
              New Game
            </button>
          </div>
        ) : isMyTurn ? (
          <p className="text-green-400 font-semibold text-sm animate-pulse">
            Your turn!
          </p>
        ) : (
          <p className="text-gray-500 text-sm">
            Waiting for <span className="text-white">{currentPlayer?.name}</span>...
          </p>
        )}
      </div>

      {/* Guess board */}
      <div className="w-full max-w-lg space-y-2 flex flex-col items-center">
        {game.guesses.map((g, i) => (
          <GuessRow
            key={g.id}
            guess={g}
            playerName={g.playerName}
            playerColor={PLAYER_COLORS[game.players.findIndex((p) => p.id === g.playerId) % 4]}
          />
        ))}

        {/* Current input row */}
        {!isFinished && isMyTurn && (
          <div className={`flex gap-1.5 justify-center ${inputShake ? "animate-shake" : ""}`}>
            {Array(5).fill(null).map((_, i) => (
              <Tile
                key={i}
                letter={currentInput[i] || ""}
              />
            ))}
          </div>
        )}

        {/* Empty rows */}
        {!isFinished && (() => {
          const totalRows = game.maxGuesses * game.players.length;
          const filledRows = game.guesses.length + (isMyTurn ? 1 : 0);
          const emptyRows = Math.max(0, totalRows - filledRows);
          return Array(Math.min(emptyRows, 3)).fill(null).map((_, i) => (
            <GuessRow key={`empty-${i}`} guess={null} />
          ));
        })()}
      </div>

      {/* Error message */}
      {error && (
        <p className="text-red-400 text-sm text-center">{error}</p>
      )}

      {/* Keyboard */}
      {!isFinished && (
        <div className="w-full max-w-lg mt-auto pt-2">
          <Keyboard
            onKey={handleKey}
            letterStates={letterStates}
            disabled={!isMyTurn || submitting}
          />
        </div>
      )}
    </div>
  );
}
