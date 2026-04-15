/**
 * Client-side market category classifier.
 * Mirrors the server's keyword-based scoring in server/src/lib/categorization.ts.
 */

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  crypto: [
    "bitcoin", "btc", "ethereum", "eth", "solana", "sol", "crypto",
    "token", "blockchain", "binance", "coinbase", "defi", "nft", "stablecoin",
  ],
  politics: [
    "election", "president", "parliament", "senate", "vote", "government",
    "minister", "politic", "candidate", "campaign", "trump", "biden", "congress",
  ],
  sports: [
    "match", "goal", "league", "championship", "nba", "nfl", "uefa",
    "world cup", "tennis", "formula 1", "soccer", "football", "baseball",
    "hockey", "cricket", "olympics",
  ],
  tech: [
    "ai", "llm", "gpt", "claude", "google", "openai", "apple", "microsoft",
    "tesla", "software", "chip", "semiconductor", "nvidia", "startup", "saas",
  ],
  science: [
    "science", "research", "study", "space", "nasa", "spacex", "fusion",
    "quantum", "climate", "physics", "biology", "vaccine", "medical",
  ],
};

export const MARKET_CATEGORIES = [
  "all",
  "crypto",
  "sports",
  "politics",
  "tech",
  "science",
] as const;

export type MarketCategory = (typeof MARKET_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<MarketCategory, string> = {
  all: "All",
  crypto: "Crypto",
  sports: "Sports",
  politics: "Politics",
  tech: "Tech",
  science: "Science",
};

export const CATEGORY_EMOJI: Record<MarketCategory, string> = {
  all: "🌐",
  crypto: "₿",
  sports: "⚽",
  politics: "🏛️",
  tech: "💻",
  science: "🔬",
};

export function classifyMarketCategory(
  title: string,
  description?: string,
): string {
  const content = `${title} ${description || ""}`.toLowerCase();
  const scores = new Map<string, number>();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (content.includes(keyword)) {
        score += keyword.length > 4 ? 2 : 1;
      }
    }
    scores.set(category, score);
  }

  let bestCategory = "general";
  let bestScore = 0;

  for (const [category, score] of scores.entries()) {
    if (score > bestScore) {
      bestCategory = category;
      bestScore = score;
    }
  }

  return bestCategory;
}
