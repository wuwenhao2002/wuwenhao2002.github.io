import { mkdir, writeFile } from "node:fs/promises";

const websiteId = "7b08b4a7-fb64-4359-8c74-eb9496518eb0";
const apiKey = process.env.UMAMI_API_KEY;

if (!apiKey) {
  throw new Error("Missing UMAMI_API_KEY secret.");
}

const endAt = Date.now();
const range = new URLSearchParams({ startAt: "0", endAt: String(endAt) });
const base = `https://api.umami.is/v1/websites/${websiteId}`;
const headers = {
  Accept: "application/json",
  Authorization: `Bearer ${apiKey}`,
};

async function getJson(url) {
  const response = await fetch(url, { headers });
  const body = await response.text();

  if (!response.ok) {
    throw new Error(`Umami API returned ${response.status}: ${body.slice(0, 500)}`);
  }

  return JSON.parse(body);
}

function metricValue(value) {
  const number = typeof value === "object" && value !== null
    ? Number(value.value)
    : Number(value);
  return Number.isFinite(number) ? number : 0;
}

const [stats, countryMetrics] = await Promise.all([
  getJson(`${base}/stats?${range}`),
  getJson(`${base}/metrics?${range}&type=country&limit=500`),
]);

if (!Array.isArray(countryMetrics)) {
  throw new Error("Unexpected country metrics response from Umami.");
}

const countries = countryMetrics
  .map(({ x, y }) => ({
    code: String(x ?? "").trim(),
    visitors: metricValue(y),
  }))
  .filter(({ code, visitors }) => code && visitors > 0)
  .sort((a, b) => b.visitors - a.visitors);

const data = {
  updatedAt: new Date(endAt).toISOString(),
  period: { startAt: 0, endAt },
  stats: {
    visitors: metricValue(stats.visitors),
    pageviews: metricValue(stats.pageviews),
    visits: metricValue(stats.visits),
  },
  countries,
};

await mkdir("assets/data", { recursive: true });
await writeFile(
  "assets/data/world-visitors.json",
  `${JSON.stringify(data, null, 2)}\n`,
  "utf8",
);

console.log(
  `Updated World Visitors: ${data.stats.visitors} visitors, ${countries.length} countries.`,
);
