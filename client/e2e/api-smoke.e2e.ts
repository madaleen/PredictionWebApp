import { expect, test } from "@playwright/test";

test("api e2e smoke: register -> create market -> place bet", async ({ request, baseURL }) => {
  const suffix = Date.now();
  const email = `e2e-${suffix}@example.com`;
  const username = `e2e_user_${suffix}`;

  const registerRes = await request.post(`${baseURL}/api/auth/register`, {
    data: {
      username,
      email,
      password: "Password123!",
    },
  });

  expect(registerRes.ok()).toBeTruthy();
  const registerBody = await registerRes.json();
  expect(registerBody.token).toBeTruthy();

  const createMarketRes = await request.post(`${baseURL}/api/markets`, {
    headers: {
      Authorization: `Bearer ${registerBody.token}`,
    },
    data: {
      title: `E2E Market ${suffix}`,
      description: "Created by Playwright smoke test",
      outcomes: ["Yes", "No"],
      category: "general",
    },
  });

  expect(createMarketRes.ok()).toBeTruthy();
  const market = await createMarketRes.json();
  expect(market.id).toBeTruthy();

  const detailsRes = await request.get(`${baseURL}/api/markets/${market.id}`);
  expect(detailsRes.ok()).toBeTruthy();
  const details = await detailsRes.json();
  expect(Array.isArray(details.outcomes)).toBeTruthy();
  expect(details.outcomes.length).toBeGreaterThan(0);

  const outcomeId = details.outcomes[0].id;

  const betRes = await request.post(`${baseURL}/api/markets/${market.id}/bets`, {
    headers: {
      Authorization: `Bearer ${registerBody.token}`,
    },
    data: {
      outcomeId,
      amount: 25,
    },
  });

  expect(betRes.ok()).toBeTruthy();
  const bet = await betRes.json();
  expect(bet.amount).toBe(25);

  const listRes = await request.get(
    `${baseURL}/api/markets?status=active&search=${encodeURIComponent(`E2E Market ${suffix}`)}`,
  );
  expect(listRes.ok()).toBeTruthy();
  const list = await listRes.json();
  expect(Array.isArray(list)).toBeTruthy();
  expect(list.some((item: { id: number }) => item.id === market.id)).toBeTruthy();
});
