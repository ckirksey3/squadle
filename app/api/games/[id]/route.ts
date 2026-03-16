import { NextRequest, NextResponse } from "next/server";
import { getGame } from "@/lib/store";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const game = getGame(id);

  if (!game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  // Never expose the word while game is active
  const { word, ...rest } = game;
  const safeGame = game.status === "finished" ? game : { ...rest, word: undefined };

  return NextResponse.json(safeGame);
}
