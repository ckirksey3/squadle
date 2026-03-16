import { NextRequest, NextResponse } from "next/server";
import { getGame, startGame } from "@/lib/store";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { playerId } = body;

  const game = getGame(id);
  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }
  if (game.status !== "waiting") {
    return NextResponse.json({ error: "Game already started" }, { status: 400 });
  }
  if (game.players.length < 1) {
    return NextResponse.json({ error: "Need at least 1 player" }, { status: 400 });
  }
  if (game.players[0].id !== playerId) {
    return NextResponse.json({ error: "Only the host can start the game" }, { status: 403 });
  }

  startGame(id);
  return NextResponse.json({ ok: true });
}
