import { NextRequest } from "next/server";
import { getGame, subscribe } from "@/lib/store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const game = getGame(id);

  if (!game) {
    return new Response("Game not found", { status: 404 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send initial state
      const { word, ...rest } = game;
      const safeGame = game.status === "finished" ? game : { ...rest, word: undefined };
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify(safeGame)}\n\n`)
      );

      // Subscribe to updates
      const unsubscribe = subscribe(id, (updatedGame) => {
        const { word: w, ...restUpdated } = updatedGame;
        const safe =
          updatedGame.status === "finished"
            ? updatedGame
            : { ...restUpdated, word: undefined };
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(safe)}\n\n`)
          );
        } catch {
          unsubscribe();
        }
      });

      // Cleanup on disconnect
      req.signal.addEventListener("abort", () => {
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
