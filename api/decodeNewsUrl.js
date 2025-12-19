/**
 * Google News URL Decoder API for Vercel
 * Decodes Google News redirect URLs to get the original article URL
 */

const axios = require('axios');
const { parse: parseHtml } = require('node-html-parser');
const { parse: parseUrl } = require('url');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

/**
 * Extract base64 string from Google News URL
 */
function getBase64Str(sourceUrl) {
  try {
    const url = parseUrl(sourceUrl);
    const pathSegments = url.pathname?.split('/') || [];
    
    if (
      url.hostname === 'news.google.com' &&
      pathSegments.length > 1 &&
      ['articles', 'read'].includes(pathSegments[pathSegments.length - 2])
    ) {
      return {
        status: true,
        base64Str: pathSegments[pathSegments.length - 1],
      };
    }
    
    return { status: false, message: 'Invalid Google News URL format.' };
  } catch (error) {
    return {
      status: false,
      message: `Error in getBase64Str: ${error.message}`,
    };
  }
}

/**
 * Fetch decoding parameters from Google News page
 */
async function getDecodingParams(base64Str) {
  const fetchParams = async (url) => {
    const response = await axios.get(url, {
      headers: { 'User-Agent': USER_AGENT },
    });
    const root = parseHtml(response.data);
    const dataElement = root.querySelector('c-wiz > div[jscontroller]');
    
    if (!dataElement) {
      throw new Error('Failed to fetch data attributes.');
    }
    
    return {
      signature: dataElement.getAttribute('data-n-a-sg'),
      timestamp: dataElement.getAttribute('data-n-a-ts'),
    };
  };

  try {
    // Try articles URL
    const articlesUrl = `https://news.google.com/articles/${base64Str}`;
    const params = await fetchParams(articlesUrl);
    return {
      status: true,
      signature: params.signature,
      timestamp: params.timestamp,
    };
  } catch {
    try {
      // Try RSS URL
      const rssUrl = `https://news.google.com/rss/articles/${base64Str}`;
      const params = await fetchParams(rssUrl);
      return {
        status: true,
        signature: params.signature,
        timestamp: params.timestamp,
      };
    } catch (error) {
      return {
        status: false,
        message: `Error in getDecodingParams: ${error.message}`,
      };
    }
  }
}

/**
 * Decode the URL using Google's batch execute API
 */
async function decodeUrl(signature, timestamp, base64Str) {
  try {
    const url = 'https://news.google.com/_/DotsSplashUi/data/batchexecute';
    const payload = [
      'Fbv4je',
      `["garturlreq",[["X","X",["X","X"],null,null,1,1,"US:en",null,1,null,null,null,null,null,0,1],"X","X",1,[1,1,1],1,1,null,0,0,null,0],${base64Str},${timestamp},"${signature}"]`,
    ];

    const headers = {
      'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
      'User-Agent': USER_AGENT,
    };

    // Nest the payload inside an additional array
    const data = `f.req=${encodeURIComponent(JSON.stringify([[payload]]))}`;

    const response = await axios.post(url, data, { headers });

    // Parse the response data
    const parsedData = JSON.parse(response.data.split('\n\n')[1]).slice(0, -2);
    const decodedUrl = JSON.parse(parsedData[0][2])[1];

    // Ensure the decoded URL starts with http or https
    if (decodedUrl.startsWith('http://') || decodedUrl.startsWith('https://')) {
      return { status: true, decodedUrl: decodedUrl };
    } else {
      return { status: false, message: 'Decoded URL is not valid.' };
    }
  } catch (error) {
    return { status: false, message: `Error in decodeUrl: ${error.message}` };
  }
}

/**
 * Main function to decode Google News URL
 */
async function decodeGoogleNewsUrl(sourceUrl, interval = 0) {
  try {
    const base64Response = getBase64Str(sourceUrl);
    if (!base64Response.status) {
      return base64Response;
    }
    console.log('base64Str:', base64Response.base64Str);

    const decodingParamsResponse = await getDecodingParams(base64Response.base64Str);
    if (!decodingParamsResponse.status) {
      return decodingParamsResponse;
    }
    console.log('decodingParams:', decodingParamsResponse);

    if (interval) {
      await new Promise((resolve) => setTimeout(resolve, interval * 1000));
    }

    const decodedUrlResponse = await decodeUrl(
      decodingParamsResponse.signature,
      decodingParamsResponse.timestamp,
      base64Response.base64Str
    );

    return decodedUrlResponse;
  } catch (error) {
    return {
      status: false,
      message: `Error in decodeGoogleNewsUrl: ${error.message}`,
    };
  }
}

/**
 * Vercel serverless function handler
 */
module.exports = async (req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ 
      status: false,
      message: 'Method not allowed. Use POST.'
    });
  }

  const { url, interval = 1 } = req.body || {};

  if (!url) {
    return res.status(400).json({
      status: false,
      message: 'Please provide a Google News URL',
      usage: 'POST /api/decodeNewsUrl with body: { "url": "https://news.google.com/articles/...", "interval": 1 }'
    });
  }

  try {
    console.log(`Decoding URL: ${url}`);
    const result = await decodeGoogleNewsUrl(url, interval);
    
    if (result.status) {
      return res.status(200).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({
      status: false,
      message: 'An error occurred while decoding the URL',
      error: error.message
    });
  }
};

