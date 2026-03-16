import { NextRequest, NextResponse } from "next/server";
import { getGame, addPlayer } from "@/lib/store";

function generateId(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { playerName } = body;

  if (!playerName?.trim()) {
    return NextResponse.json({ error: "Player name required" }, { status: 400 });
  }

  const game = getGame(id);
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }
  if (game.status !== "waiting") {
    return NextResponse.json({ error: "Game already started" }, { status: 400 });
  }
  if (game.players.length >= game.maxPlayers) {
    return NextResponse.json({ error: "Game is full" }, { status: 400 });
  }

  const playerId = generateId();
  addPlayer(id, {
    id: playerId,
    name: playerName.trim().toUpperCase(),
    turnOrder: game.players.length,
  });

  return NextResponse.json({ playerId });
}
