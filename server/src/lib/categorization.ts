const CATEGORY_KEYWORDS: Record<string, string[]> = {
  crypto: [
    "bitcoin",
    "btc",
    "ethereum",
    "eth",
    "solana",
    "sol",
    "crypto",
    "token",
    "blockchain",
    "binance",
    "coinbase",
  ],
  politics: [
    "election",
    "president",
    "parliament",
    "senate",
    "vote",
    "government",
    "minister",
    "politic",
    "candidate",
    "campaign",
  ],
  sports: [
    "match",
    "goal",
    "league",
    "championship",
    "nba",
    "nfl",
    "uefa",
    "world cup",
    "tennis",
    "formula 1",
  ],
  tech: [
    "ai",
    "llm",
    "gpt",
    "claude",
    "google",
    "openai",
    "apple",
    "microsoft",
    "tesla",
    "software",
    "chip",
    "semiconductor",
    "nvidia",
  ],
  science: [
    "science",
    "research",
    "study",
    "space",
    "nasa",
    "spacex",
    "fusion",
    "quantum",
    "climate",
    "physics",
    "biology",
  ],
};

const ALLOWED_CATEGORIES = new Set(["crypto", "politics", "sports", "tech", "science", "general"]);

export function normalizeMarketCategory(rawCategory?: string): string {
  const normalized = rawCategory?.trim().toLowerCase();
  if (!normalized) return "general";
  return ALLOWED_CATEGORIES.has(normalized) ? normalized : "general";
}

export function classifyMarketCategory(title: string, description?: string): string {
  const content = `${title} ${description || ""}`.toLowerCase();
  const scores = new Map<string, number>();

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const keyword of keywords) {
      if (content.includes(keyword)) {
        // A simple weighted keyword score acts as a lightweight text classifier.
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
