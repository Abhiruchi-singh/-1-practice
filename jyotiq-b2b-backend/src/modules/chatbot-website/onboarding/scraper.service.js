const axios = require('axios');
const cheerio = require('cheerio');
const puppeteer = require('puppeteer');
const sanitizeHtml = require('sanitize-html');
const env = require('../../../config/env');

const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'arent', 'as', 'at', 
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'cant', 'cannot', 'could', 
  'couldnt', 'did', 'didnt', 'do', 'does', 'doesnt', 'doing', 'dont', 'down', 'during', 'each', 'few', 'for', 'from', 
  'further', 'had', 'hadnt', 'has', 'hasnt', 'have', 'havent', 'having', 'he', 'hed', 'hell', 'hes', 'her', 'here', 
  'heres', 'hers', 'herself', 'him', 'himself', 'his', 'how', 'hows', 'i', 'id', 'ill', 'im', 'ive', 'if', 'in', 
  'into', 'is', 'isnt', 'it', 'its', 'itself', 'lets', 'me', 'more', 'most', 'mustnt', 'my', 'myself', 'no', 'nor', 
  'not', 'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own', 
  'same', 'shant', 'she', 'shed', 'shell', 'shes', 'should', 'shouldnt', 'so', 'some', 'such', 'than', 'that', 
  'thats', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'theres', 'these', 'they', 'theyd', 
  'theyll', 'theyre', 'theyve', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was', 
  'wasnt', 'we', 'wed', 'well', 'were', 'weve', 'werent', 'what', 'whats', 'when', 'whens', 'where', 'wheres', 
  'which', 'while', 'who', 'whos', 'whom', 'why', 'whys', 'with', 'wont', 'would', 'wouldnt', 'you', 'youd', 
  'youll', 'youre', 'youve', 'your', 'yours', 'yourself', 'yourselves'
]);

/**
 * Strips out script tags, navbars, footers, and other structural boilerplate from raw HTML.
 */
const preCleanHtml = (html) => {
  return sanitizeHtml(html, {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'span', 'div', 'ul', 'ol', 'li', 'details', 'summary'
    ],
    allowedAttributes: {},
    nonTextTags: ['style', 'script', 'textarea', 'noscript', 'iframe', 'nav', 'footer', 'header', 'button']
  });
};

/**
 * Automatically extracts up to 5 unique keywords from a string of text.
 */
const generateKeywords = (question, answer) => {
  const text = `${question} ${answer}`.toLowerCase();
  const words = text.match(/\b[a-z]{3,15}\b/g) || [];
  const uniqueWords = [...new Set(words)];

  const keywords = uniqueWords
    .filter(word => !STOP_WORDS.has(word))
    .slice(0, 5);

  return keywords;
};

/**
 * Runs the heuristics engine to extract QA pairs from clean HTML using Cheerio.
 */
const parseHtmlToFAQs = (html) => {
  const $ = cheerio.load(html);
  const faqs = [];
  const seenQuestions = new Set();

  const addFaq = (q, a) => {
    const cleanQ = q.replace(/\s+/g, ' ').trim();
    const cleanA = a.replace(/\s+/g, ' ').trim();

    if (
      cleanQ.length >= 10 && cleanQ.length <= 250 &&
      cleanA.length >= 15 && cleanA.length <= 2000 &&
      !seenQuestions.has(cleanQ.toLowerCase())
    ) {
      seenQuestions.add(cleanQ.toLowerCase());
      faqs.push({
        question: cleanQ,
        answer: cleanA,
        keywords: generateKeywords(cleanQ, cleanA)
      });
    }
  };

  // Heuristic A: Accordion details/summary tags
  $('details').each((_, elem) => {
    const summary = $(elem).find('summary').first();
    if (summary.length) {
      const question = summary.text();
      // Remove summary node momentarily to get only the remaining description text
      const clone = $(elem).clone();
      clone.find('summary').remove();
      const answer = clone.text();
      addFaq(question, answer);
    }
  });

  // Heuristic B: Heading-to-Paragraph pairs and Question Headings
  $('h1, h2, h3, h4, h5, h6').each((_, elem) => {
    const headingText = $(elem).text().trim();
    
    // Check if heading looks like a question or is a known FAQ section heading
    const isQuestion = headingText.endsWith('?') || 
      /^(what|how|why|who|where|when|which|pricing|refund|delivery|shipping|return)/i.test(headingText);

    if (isQuestion) {
      let answerText = '';
      let sibling = $(elem).next();

      // Gather sibling paragraph or list content until another heading is found
      while (sibling.length && !/^(h1|h2|h3|h4|h5|h6)$/i.test(sibling[0].name)) {
        if (/^(p|span|li|div)$/i.test(sibling[0].name)) {
          answerText += ' ' + sibling.text();
        }
        sibling = sibling.next();
      }

      if (answerText.trim()) {
        addFaq(headingText, answerText);
      }
    }
  });

  // Heuristic C: Paragraphs ending with a question mark followed by a paragraph
  $('p').each((_, elem) => {
    const pText = $(elem).text().trim();
    if (pText.endsWith('?') && pText.length >= 10 && pText.length <= 150) {
      const sibling = $(elem).next('p');
      if (sibling.length) {
        addFaq(pText, sibling.text());
      }
    }
  });

  return faqs;
};

/**
 * Fetches page source using Puppeteer (Headless Browser) as a backup for dynamic SPAs.
 */
const fetchWithPuppeteer = async (url) => {
  console.log(`Puppeteer fallback initiated for: ${url}`);
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36');
    
    // Set viewport and network timeouts
    await page.setViewport({ width: 1280, height: 800 });
    await page.goto(url, {
      waitUntil: 'networkidle2',
      timeout: env.scraperTimeoutMs || 30000
    });

    const html = await page.content();
    return html;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
};

/**
 * Main scraper function. Tries Axios first, then falls back to Puppeteer if needed.
 */
const scrapeAndExtract = async (url) => {
  let html = '';
  let usedPuppeteer = false;

  try {
    const response = await axios.get(url, {
      timeout: env.scraperTimeoutMs || 30000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
      }
    });
    html = response.data;
  } catch (error) {
    console.error(`Axios GET failed for ${url}. Falling back to Puppeteer. Error:`, error.message);
  }

  // If Axios failed or returned sparse/no HTML content, invoke Puppeteer fallback
  const isSparse = !html || html.length < 500;
  if (isSparse) {
    try {
      html = await fetchWithPuppeteer(url);
      usedPuppeteer = true;
    } catch (error) {
      throw new Error(`Scraping failed. Both Axios and Puppeteer attempts failed. Details: ${error.message}`);
    }
  }

  // Pre-clean structural HTML noise
  const cleanHtml = preCleanHtml(html);

  // Extract FAQs
  const faqs = parseHtmlToFAQs(cleanHtml);

  return {
    url,
    usedPuppeteer,
    faqCount: faqs.length,
    faqs
  };
};

module.exports = {
  scrapeAndExtract
};
