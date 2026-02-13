const form = document.getElementById("search-form");
const statusEl = document.getElementById("status");
const resultsEl = document.getElementById("results");
const sourcesEl = document.getElementById("sources");

function formatBRL(value) {
  if (!value || Number.isNaN(value)) return "";
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
  }).format(value);
}

function renderSources(sources) {
  sourcesEl.innerHTML = "";
  sources.forEach((source) => {
    const div = document.createElement("div");
    div.className = "source";
    const note = source.note ? ` - ${source.note}` : "";
    div.textContent = `${source.name}: ${source.status} (${source.count})${note}`;
    sourcesEl.appendChild(div);
  });
}

function renderResults(items) {
  resultsEl.innerHTML = "";

  if (!items.length) {
    resultsEl.textContent = "Nenhum resultado encontrado.";
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card";

    const img = document.createElement("img");
    img.src = item.image || "https://via.placeholder.com/80x80?text=+";
    img.alt = item.title;

    const info = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = item.title;
    const meta = document.createElement("p");
    const rating = item.rating ? `nota ${item.rating}` : "sem nota";
    const reviews = item.reviews ? `${item.reviews} avaliacoes` : "";
    meta.textContent = `${item.source} - ${rating} ${reviews}`.trim();

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = formatBRL(item.price);

    const link = document.createElement("a");
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = "Ver produto";

    info.appendChild(title);
    info.appendChild(meta);
    info.appendChild(link);

    card.appendChild(img);
    card.appendChild(info);
    card.appendChild(price);

    resultsEl.appendChild(card);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const query = document.getElementById("query").value.trim();
  const lang = document.getElementById("lang").value;
  const strictLang = document.getElementById("strict-lang").checked;

  if (!query) return;

  statusEl.textContent = "Buscando...";
  resultsEl.innerHTML = "";
  sourcesEl.innerHTML = "";

  try {
    const response = await fetch(
      `/api/search?query=${encodeURIComponent(query)}&lang=${encodeURIComponent(
        lang
      )}&strictLang=${strictLang}`
    );
    const data = await response.json();

    if (!response.ok) {
      statusEl.textContent = data.error || "Falha na busca";
      return;
    }

    statusEl.textContent = `${data.total} resultados ranqueados`;
    renderSources(data.sources || []);
    renderResults(data.results || []);
  } catch (error) {
    statusEl.textContent = "Falha na busca";
  }
});
