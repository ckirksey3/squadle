import { NextRequest, NextResponse } from "next/server";
import { getGame, addGuess, evaluateGuess } from "@/lib/store";

function generateId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { playerId, word } = body;

  if (!word || word.length !== 5 || !/^[a-zA-Z]{5}$/.test(word)) {
    return NextResponse.json({ error: "Guess must be 5 letters" }, { status: 400 });
  }

  const upperWord = word.toUpperCase();

  const game = getGame(id);
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }
  if (game.status !== "active") {
    return NextResponse.json({ error: "Game is not active" }, { status: 400 });
  }

  const currentPlayer = game.players[game.currentPlayerIndex];
  if (currentPlayer.id !== playerId) {
    return NextResponse.json({ error: "Not your turn" }, { status: 403 });
  }

  const result = evaluateGuess(upperWord, game.word);

  const guess = {
    id: generateId(),
    playerId,
    playerName: currentPlayer.name,
    word: upperWord,
    result,
    createdAt: new Date().toISOString(),
  };

  addGuess(id, guess);
  return NextResponse.json({ result });
}
