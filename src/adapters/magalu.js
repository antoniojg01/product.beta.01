const fetch = require("node-fetch");
const cheerio = require("cheerio");
const { config } = require("../config");

function parsePriceBRL(text) {
  if (!text) return null;
  const normalized = text
    .replace(/\s+/g, " ")
    .replace(/[^0-9,\.]/g, "")
    .replace(/\./g, "")
    .replace(/,(\d{2})$/, ".$1");
  const value = parseFloat(normalized);
  return Number.isNaN(value) ? null : value;
}

function parseRating(text) {
  if (!text) return null;
  const value = parseFloat(text.replace(",", "."));
  return Number.isNaN(value) ? null : value;
}

function parseReviews(text) {
  if (!text) return null;
  const digits = text.replace(/[^0-9]/g, "");
  const value = parseInt(digits, 10);
  return Number.isNaN(value) ? null : value;
}

async function searchMagalu({ query }) {
  const url = `https://www.magazineluiza.com.br/busca/${encodeURIComponent(
    query
  )}/`;
  const items = [];

  try {
    const response = await fetch(url, {
      headers: { "user-agent": config.userAgent },
      timeout: config.timeoutMs
    });
    const html = await response.text();
    if (html.includes("Captcha Magalu") || html.includes("Radware Bot Manager")) {
      return {
        name: "Magalu",
        status: "blocked",
        note: "Captcha/anti-bot block. Use official APIs or direct product URLs",
        items: []
      };
    }
    const $ = cheerio.load(html);

    const cards = $("a[href*='/p/']");

    cards.each((_, element) => {
      const link = $(element).attr("href");
      const title = $(element).attr("title") || $(element).text().trim();
      const card = $(element).closest("li, div");
      const priceText = card
        .find("[data-testid='price-value']")
        .first()
        .text()
        .trim();
      const fallbackPriceText = card
        .find("[data-testid='price-value'] span")
        .first()
        .text()
        .trim();
      const price = parsePriceBRL(priceText || fallbackPriceText);

      const ratingText = card
        .find("[data-testid='rating']")
        .first()
        .text()
        .trim();
      const rating = parseRating(ratingText);

      const reviewsText = card
        .find("[data-testid='rating-count']")
        .first()
        .text()
        .trim();
      const reviews = parseReviews(reviewsText);

      const image = card.find("img").first().attr("src") || null;

      if (title && link && price) {
        items.push({
          id: link,
          title,
          price,
          url: link.startsWith("http")
            ? link
            : `https://www.magazineluiza.com.br${link}`,
          image,
          rating,
          reviews,
          source: "Magalu",
          currency: "BRL"
        });
      }
    });

    return {
      name: "Magalu",
      status: "ok",
      items
    };
  } catch (error) {
    return {
      name: "Magalu",
      status: "error",
      note: error.message,
      items: []
    };
  }
}

module.exports = { searchMagalu };
