import { NextRequest, NextResponse } from "next/server";
import { createGame } from "@/lib/store";
import { getRandomWord } from "@/lib/words";

function generateId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { playerName } = body;

  if (!playerName?.trim()) {
    return NextResponse.json({ error: "Player name required" }, { status: 400 });
  }

  const gameId = generateId();
  const playerId = generateId();
  const word = getRandomWord();

  const game = createGame(gameId, word);

  // Add creator as first player
  game.players.push({
    id: playerId,
    name: playerName.trim().toUpperCase(),
    turnOrder: 0,
  });

  return NextResponse.json({ gameId, playerId });
}
