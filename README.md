# Turf Scraper - Lightweight Puppeteer API for Vercel

A lightweight Express API that runs Puppeteer with Chromium on Vercel to scrape Google News articles.

## Features

- 🚀 Serverless deployment on Vercel
- 🔍 Google News scraping by query
- ⏰ Filter articles by time period (days)
- 🎯 Lightweight and optimized for Vercel
- 🔄 Works both locally and on Vercel

## Installation

```bash
npm install
```

## Local Development

```bash
npm install
npm run dev
```

Then visit: `http://localhost:3000/api/scrape?query=technology&period=7`

## API Usage

### Endpoints

#### 1. Scrape Google News

```
GET /api/scrape
```

### Query Parameters

- `query` (required): Search query for Google News
- `period` (optional): Number of days to filter articles (default: 7)

### Examples

```bash
# Search for "technology" articles from last 7 days
curl "https://your-app.vercel.app/api/scrape?query=technology&period=7"

# Search for "climate change" articles from last 30 days
curl "https://your-app.vercel.app/api/scrape?query=climate%20change&period=30"
```

### Response Format

```json
{
  "success": true,
  "query": "technology",
  "period": "7d",
  "totalArticles": 25,
  "filteredArticles": 15,
  "articles": [
    {
      "title": "Article Title",
      "pubDate": "2025-10-09T12:00:00Z",
      "link": "https://news.google.com/..."
    }
  ]
}
```

**Note**: The API uses Google News's native time filtering (`when=Xd`) for optimal performance.

---

#### 2. Decode Google News URL

```
POST /api/decodeNewsUrl
```

Decodes Google News redirect URLs to get the original article URL.

**Request Body**:

- `url` (required): Google News article URL
- `interval` (optional): Wait interval in seconds before decoding (default: 1)

**Examples**:

```bash
# Decode a Google News URL
curl -X POST "http://localhost:3000/api/decodeNewsUrl" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://news.google.com/articles/CBMiX2h0dHBzOi8vd3d3LnRlY2hjcnVuY2guY29tLzIwMjMvMDkvMTIvb3Blbm",
    "interval": 1
  }'

# After deploying to Vercel
curl -X POST "https://your-app.vercel.app/api/decodeNewsUrl" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://news.google.com/articles/..."}'
```

**Response Format**:

```json
{
  "status": true,
  "decodedUrl": "https://www.techcrunch.com/2023/09/12/article-title"
}
```

**Error Response**:

```json
{
  "status": false,
  "message": "Invalid Google News URL format."
}
```

## Deploy to Vercel

```bash
vercel
```

Or connect your GitHub repository to Vercel for automatic deployments.

## Environment Variables

No environment variables are required for basic functionality.

## Dependencies

- `express`: Web framework
- `puppeteer`: For local development
- `puppeteer-core`: For Vercel deployment
- `@sparticuz/chromium`: Chromium binary for Vercel serverless
- `axios`: HTTP client for making requests
- `node-html-parser`: HTML parsing for extracting Google News parameters

## How It Works

The API automatically detects whether it's running on Vercel or locally:

- **On Vercel**: Uses `@sparticuz/chromium` for a lightweight Chromium binary optimized for serverless
- **Locally**: Uses regular `puppeteer` with full Chrome/Chromium

This ensures optimal performance in both environments without manual configuration.

## Complete Workflow Example

Here's how to use both endpoints together:

```bash
# 1. Scrape Google News for articles
curl "http://localhost:3000/api/scrape?query=technology&period=7" > articles.json

# 2. Decode a Google News URL from the results
curl -X POST "http://localhost:3000/api/decodeNewsUrl" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://news.google.com/articles/CBMiX2h0dHBz...","interval":1}'
```

## Notes

- The API scrapes Google News which may have rate limits
- Vercel free tier has a 10-second execution limit for serverless functions
- Consider implementing caching for frequently requested queries
- The decoding endpoint uses a 1-second interval by default to be respectful of Google's servers
