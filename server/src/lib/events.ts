import { EventEmitter } from "node:events";

export const eventBus = new EventEmitter();

export const EVENTS = {
  MARKET_UPDATED: "market_updated",
  BET_PLACED: "bet_placed",
  MARKET_RESOLVED: "market_resolved",
};

export function broadcastMarketUpdate(marketId: number) {
  eventBus.emit(EVENTS.MARKET_UPDATED, { marketId });
}

export function broadcastBetPlacement(bet: any) {
  eventBus.emit(EVENTS.BET_PLACED, bet);
}

export function broadcastMarketResolution(marketId: number, outcomeId: number) {
  eventBus.emit(EVENTS.MARKET_RESOLVED, { marketId, outcomeId });
}
