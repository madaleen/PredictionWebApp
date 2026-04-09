import { Elysia } from "elysia";
import { eventBus, EVENTS } from "../lib/events";

export const realtimeRoutes = new Elysia({ prefix: "/api/realtime" })
  .get("/events", ({ set }) => {
    set.headers["Content-Type"] = "text/event-stream";
    set.headers["Cache-Control"] = "no-cache";
    set.headers["Connection"] = "keep-alive";

    let heartbeat: ReturnType<typeof setInterval>;
    let onMarketUpdated: any;
    let onBetPlaced: any;
    let onMarketResolved: any;

    return new ReadableStream({
      start(controller) {
        const handler = (event: string, data: any) => {
          try {
            controller.enqueue(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
          } catch {
            // Ignore if closed
          }
        };

        onMarketUpdated = (data: any) => handler(EVENTS.MARKET_UPDATED, data);
        onBetPlaced = (data: any) => handler(EVENTS.BET_PLACED, data);
        onMarketResolved = (data: any) => handler(EVENTS.MARKET_RESOLVED, data);

        eventBus.on(EVENTS.MARKET_UPDATED, onMarketUpdated);
        eventBus.on(EVENTS.BET_PLACED, onBetPlaced);
        eventBus.on(EVENTS.MARKET_RESOLVED, onMarketResolved);

        // Keep-alive heartbeat
        heartbeat = setInterval(() => {
          try {
            controller.enqueue(": heartbeat\n\n");
          } catch {
            // Ignore if closed
          }
        }, 30000);
      },
      cancel() {
        if (heartbeat) clearInterval(heartbeat);
        if (onMarketUpdated) eventBus.off(EVENTS.MARKET_UPDATED, onMarketUpdated);
        if (onBetPlaced) eventBus.off(EVENTS.BET_PLACED, onBetPlaced);
        if (onMarketResolved) eventBus.off(EVENTS.MARKET_RESOLVED, onMarketResolved);
      }
    });
  });
