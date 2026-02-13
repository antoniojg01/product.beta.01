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

function parseReviews(text) {
  if (!text) return null;
  const digits = text.replace(/[^0-9]/g, "");
  const value = parseInt(digits, 10);
  return Number.isNaN(value) ? null : value;
}

async function searchMercadoLivre({ query }) {
  const url = `https://lista.mercadolivre.com.br/${encodeURIComponent(query)}`;
  const items = [];

  try {
    const response = await fetch(url, {
      headers: { "user-agent": config.userAgent },
      timeout: config.timeoutMs
    });
    const html = await response.text();
    const $ = cheerio.load(html);

    $("li.ui-search-layout__item").each((_, element) => {
      const title =
        $(element).find("a.poly-component__title").first().text().trim() ||
        $(element).find("h2.ui-search-item__title").text().trim();
      const link =
        $(element).find("a.poly-component__title").attr("href") ||
        $(element).find("a.ui-search-link").attr("href") ||
        $(element).find("a.ui-search-item__group__element").attr("href");

      const priceRoot = $(element).find(".poly-price__current").first();
      const priceFraction = priceRoot
        .find("span.andes-money-amount__fraction")
        .first()
        .text()
        .trim();
      const priceCents = priceRoot
        .find("span.andes-money-amount__cents")
        .first()
        .text()
        .trim();
      let priceText = priceCents
        ? `${priceFraction},${priceCents}`
        : priceFraction;
      if (!priceText) {
        const fallbackFraction = $(element)
          .find("span.andes-money-amount__fraction")
          .first()
          .text()
          .trim();
        const fallbackCents = $(element)
          .find("span.andes-money-amount__cents")
          .first()
          .text()
          .trim();
        priceText = fallbackCents
          ? `${fallbackFraction},${fallbackCents}`
          : fallbackFraction;
      }
      const price = parsePriceBRL(priceText);

      const ratingBlock = $(element)
        .find(".poly-component__review-compacted")
        .first()
        .text()
        .trim();
      const ratingMatch = ratingBlock.match(/(\d+(?:[\.,]\d+)?)/);
      const rating = ratingMatch
        ? parseFloat(ratingMatch[1].replace(",", "."))
        : null;

      const reviewsText = $(element)
        .find(".ui-search-reviews__amount")
        .first()
        .text()
        .trim();
      const reviews = parseReviews(reviewsText);

      const image =
        $(element).find("img.poly-component__picture").first().attr("src") ||
        $(element).find("img").first().attr("src") ||
        null;

      if (title && link && price) {
        items.push({
          id: link,
          title,
          price,
          url: link,
          image,
          rating,
          reviews,
          source: "Mercado Livre",
          currency: "BRL"
        });
      }
    });

    return {
      name: "Mercado Livre",
      status: "ok",
      items
    };
  } catch (error) {
    return {
      name: "Mercado Livre",
      status: "error",
      note: error.message,
      items: []
    };
  }
}

module.exports = { searchMercadoLivre };
