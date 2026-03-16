"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!playerName.trim()) return;
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/games", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create game");

      // Store player identity in sessionStorage
      sessionStorage.setItem(`player_${data.gameId}`, data.playerId);
      router.push(`/game/${data.gameId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-6xl font-black tracking-tight">
            <span className="text-green-400">S</span>
            <span className="text-white">Q</span>
            <span className="text-yellow-400">U</span>
            <span className="text-green-400">A</span>
            <span className="text-white">D</span>
            <span className="text-yellow-400">L</span>
            <span className="text-green-400">E</span>
          </h1>
          <p className="text-gray-400 text-lg">
            Multiplayer word guessing — up to 4 players
          </p>
        </div>

        {/* How to play */}
        <div className="bg-gray-900 rounded-2xl p-5 space-y-3 text-sm text-gray-300">
          <h2 className="text-white font-semibold text-base">How to play</h2>
          <ul className="space-y-2">
            <li className="flex gap-2">
              <span className="text-green-400">●</span>
              Guess a 5-letter word. Players take turns.
            </li>
            <li className="flex gap-2">
              <span className="text-green-400">■</span>
              <span>
                <span className="bg-green-600 text-white px-1 rounded text-xs font-bold">GREEN</span>
                {" "}= correct letter, correct spot
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-yellow-400">■</span>
              <span>
                <span className="bg-yellow-500 text-white px-1 rounded text-xs font-bold">YELLOW</span>
                {" "}= correct letter, wrong spot
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-gray-500">■</span>
              <span>
                <span className="bg-gray-600 text-white px-1 rounded text-xs font-bold">GRAY</span>
                {" "}= letter not in word
              </span>
            </li>
            <li className="flex gap-2">
              <span className="text-blue-400">●</span>
              First player to guess correctly wins!
            </li>
          </ul>
        </div>

        {/* Create game form */}
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-400 mb-2">
              Your name
            </label>
            <input
              id="name"
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              placeholder="Enter your name"
              maxLength={20}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition"
            />
          </div>

          {error && (
            <p className="text-red-400 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={!playerName.trim() || loading}
            className="w-full bg-green-500 hover:bg-green-400 disabled:bg-gray-700 disabled:text-gray-500 text-white font-bold py-3 px-6 rounded-xl transition text-lg"
          >
            {loading ? "Creating..." : "Create New Game"}
          </button>
        </form>

        <p className="text-center text-gray-600 text-sm">
          Have a game link? Open it to join.
        </p>
      </div>
    </main>
  );
}
