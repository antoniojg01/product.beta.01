const express = require("express");
const path = require("path");
const { searchAll } = require("./src/search");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/search", async (req, res) => {
  const query = String(req.query.query || "").trim();
  const lang = String(req.query.lang || "any").trim().toLowerCase();
  const strictLang = String(req.query.strictLang || "true").trim() !== "false";

  if (!query) {
    return res.status(400).json({ error: "query is required" });
  }

  try {
    const result = await searchAll({ query, lang, strictLang });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ error: "search failed", details: error.message });
  }
});

app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`Server running on http://localhost:${port}`);
});
