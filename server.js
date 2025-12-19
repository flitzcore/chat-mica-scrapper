const express = require('express');
const scrapeHandler = require('./api/scrape');

const app = express();
const PORT = process.env.PORT || 3000;

// Parse JSON bodies
app.use(express.json());

// Mount the scrape API
app.post('/api/scrape', scrapeHandler);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Turf Scraper API',
    endpoints: {
      scrape: 'GET /api/scrape?query=your+search&period=7',
      decodeNewsUrl: 'POST /api/decodeNewsUrl with body: { "url": "...", "interval": 1 }'
    },
    examples: {
      scrape: `http://localhost:${PORT}/api/scrape?query=technology&period=7`,
      decodeNewsUrl: `curl -X POST http://localhost:${PORT}/api/decodeNewsUrl -H "Content-Type: application/json" -d '{"url":"https://news.google.com/articles/...","interval":1}'`
    }
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📝 Scrape: http://localhost:${PORT}/api/scrape?query=technology&period=7`);
});

