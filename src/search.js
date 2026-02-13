const { config } = require("./config");
const { searchMercadoLivre } = require("./adapters/mercadoLivre");
const { searchMagalu } = require("./adapters/magalu");
const { searchAmazon } = require("./adapters/amazon");
const { searchShopee } = require("./adapters/shopee");
const { searchAliExpress } = require("./adapters/aliexpress");

const adapters = [
  searchMercadoLivre,
  searchMagalu,
  searchAmazon,
  searchShopee,
  searchAliExpress
];

function normalizeRating(rating) {
  if (typeof rating !== "number" || Number.isNaN(rating)) return 0.6;
  return Math.max(0, Math.min(1, rating / 5));
}

function normalizeReviews(count) {
  if (typeof count !== "number" || Number.isNaN(count)) return 0.2;
  const capped = Math.min(count, config.reviewLogCap);
  return Math.log1p(capped) / Math.log1p(config.reviewLogCap);
}

function computeScore(item) {
  const ratingScore = normalizeRating(item.rating);
  const reviewScore = normalizeReviews(item.reviews);
  const quality =
    config.weights.rating * ratingScore + config.weights.reviews * reviewScore;

  const price = item.price > 0 ? item.price : Number.POSITIVE_INFINITY;
  return quality / price;
}

function normalizeText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function applyLanguageFilter(items, lang, strictLang) {
  if (lang !== "pt") return { items, languageFiltered: false };
  const tokens = ["portugues", "portugu", "pt-br", "ptbr", "pt br", "em pt"];
  const filtered = items.filter((item) => {
    const title = normalizeText(item.title);
    return tokens.some((token) => title.includes(token));
  });

  if (filtered.length === 0) {
    return { items, languageFiltered: false };
  }

  return { items: strictLang ? filtered : items, languageFiltered: true };
}

async function searchAll({ query, lang, strictLang }) {
  const results = [];
  const sources = [];

  for (const adapter of adapters) {
    const source = await adapter({ query, lang, strictLang });
    sources.push({
      name: source.name,
      status: source.status,
      note: source.note || null,
      count: source.items.length
    });

    const { items, languageFiltered } = applyLanguageFilter(
      source.items,
      lang,
      strictLang
    );

    const scored = items.map((item) => ({
      ...item,
      score: computeScore(item),
      languageFiltered
    }));

    results.push(...scored);
  }

  const ranked = results
    .filter((item) => Number.isFinite(item.score))
    .sort((a, b) => b.score - a.score)
    .slice(0, 50);

  return {
    query,
    lang,
    strictLang,
    total: ranked.length,
    sources,
    results: ranked
  };
}

module.exports = { searchAll };
