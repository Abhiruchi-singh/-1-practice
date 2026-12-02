const { v4: uuidv4 } = require('uuid');
const scrapeJobRepository = require('./scrape-job.repository');
const widgetService = require('../widget/widget.service');
const faqRepository = require('../faq/faq.repository');
const scraperService = require('./scraper.service');
// NOTE: redis-client lives in the main branch. Stubbed out here until merge.
const AppError = require('../../../common/errors/app-error');
const env = require('../../../config/env');

// No-op cache helper (Redis unavailable on this branch)
const delCache = async (_key) => {};

const bustWidgetCache = async (widgetUuid) => {
  await delCache(`widget:config:${widgetUuid}`);
  await delCache(`widget:bundle:${widgetUuid}`);
};

/**
 * Parses domain hostname from a raw URL string
 */
const extractDomain = (urlStr) => {
  try {
    const parsed = new URL(urlStr);
    // Remove "www." prefix if present
    return parsed.hostname.replace(/^www\./i, '');
  } catch (err) {
    throw new AppError('Invalid website URL structure.', 400, '01');
  }
};

/**
 * Runs the scraping engine asynchronously, processes/saves the result and busts cache.
 */
const runScrapeBackground = async (jobId, widgetId, url, widgetUuid) => {
  try {
    // 1. Mark job as processing
    await scrapeJobRepository.updateJob(jobId, {
      status: 'processing',
      startedAt: new Date()
    });

    // 2. Perform scraping & extraction
    const scrapeResult = await scraperService.scrapeAndExtract(url);

    // 3. Save extracted QAs to database
    if (scrapeResult.faqs && scrapeResult.faqs.length > 0) {
      for (const faq of scrapeResult.faqs) {
        await faqRepository.createFaq({
          uuid: uuidv4(),
          widgetId,
          question: faq.question,
          answer: faq.answer,
          keywords: faq.keywords,
          source: 'scraped',
          isActive: true,
          sortOrder: 0,
          hitCount: 0
        });
      }

      // Bust the cached widget config & JS bundle
      await bustWidgetCache(widgetUuid);
    }

    // 4. Mark job as completed
    await scrapeJobRepository.updateJob(jobId, {
      status: 'completed',
      completedAt: new Date(),
      result: {
        faqCount: scrapeResult.faqCount,
        usedPuppeteer: scrapeResult.usedPuppeteer,
        url: scrapeResult.url
      }
    });

  } catch (err) {
    console.error(`Background onboarding scrape failed for job ${jobId}:`, err);

    // Mark job as failed and record error message
    await scrapeJobRepository.updateJob(jobId, {
      status: 'failed',
      completedAt: new Date(),
      error: err.message || 'Unknown scraping execution failure.'
    });
  }
};

/**
 * Initiates onboarding. Validates inputs, creates/updates widget, checks rate limits, and triggers background scraping.
 */
const startOnboarding = async (tenantId, payload) => {
  const { url, widgetUuid } = payload;
  const domain = extractDomain(url);

  // 1. Verify Rate Limit (max 5 runs per hour by default)
  const jobCount = await scrapeJobRepository.getJobCountInLastHour(tenantId);
  const limit = env.maxScrapeJobsPerHour || 5;
  if (jobCount >= limit) {
    throw new AppError(`Rate limit exceeded. Maximum ${limit} website scrape jobs allowed per hour.`, 429, '03');
  }

  let widget;

  // 2. Resolve widget (create new one if UUID is not provided, or fetch and update if it is)
  if (!widgetUuid) {
    widget = await widgetService.createWidget(tenantId, {
      name: `Chat Widget - ${domain}`,
      allowedDomains: [domain],
      greetingMsg: `👋 Hi! Welcome to ${domain}. How can we help you?`,
      fallbackMsg: `We're currently offline. Please leave us your details or reach out at:`,
      contactPhone: ''
    });
  } else {
    // Verify widget exists and belongs to the tenant
    widget = await widgetService.getWidgetByUuid(widgetUuid);
    if (!widget) {
      throw new AppError('Widget not found.', 404, '04');
    }
    if (widget.tenant_id !== tenantId) {
      throw new AppError('Unauthorized access to widget.', 403, '06');
    }

    // Append domain to allowed list if not present
    let currentDomains = [];
    try {
      currentDomains = typeof widget.allowed_domains === 'string' 
        ? JSON.parse(widget.allowed_domains) 
        : (widget.allowed_domains || []);
    } catch (_) {
      currentDomains = [];
    }

    if (!currentDomains.includes(domain)) {
      currentDomains.push(domain);
      await widgetService.updateWidget(widget.uuid, tenantId, {
        allowedDomains: currentDomains
      });
      // Re-fetch updated widget
      widget = await widgetService.getWidgetByUuid(widget.uuid);
    }
  }

  // 3. Create Scrape Job record
  const jobUuid = uuidv4();
  const job = await scrapeJobRepository.createJob({
    uuid: jobUuid,
    tenantId,
    url,
    status: 'pending'
  });

  // 4. Trigger asynchronous background scraping process (fire-and-forget)
  // We use setImmediate or simply run it in the background without waiting for completion
  setImmediate(() => {
    runScrapeBackground(job.id, widget.id, url, widget.uuid);
  });

  // 5. Get embed code
  const embed = await widgetService.getEmbedScript(widget.uuid);

  return {
    widget: {
      uuid: widget.uuid,
      name: widget.name,
      brandColor: widget.brand_color,
      allowedDomains: typeof widget.allowed_domains === 'string' 
        ? JSON.parse(widget.allowed_domains) 
        : (widget.allowed_domains || [])
    },
    embed,
    scrapeJob: {
      uuid: job.uuid,
      status: job.status,
      url: job.url
    }
  };
};

/**
 * Retrieves the status and result of a scrape job
 */
const getJobStatus = async (tenantId, jobUuid) => {
  const job = await scrapeJobRepository.getJobByUuid(jobUuid);
  if (!job) {
    throw new AppError('Scraping job not found.', 404, '04');
  }

  if (job.tenant_id !== tenantId) {
    throw new AppError('Unauthorized access to scraping job.', 403, '06');
  }

  return {
    uuid: job.uuid,
    url: job.url,
    status: job.status,
    startedAt: job.started_at,
    completedAt: job.completed_at,
    result: typeof job.result === 'string' ? JSON.parse(job.result) : job.result,
    error: job.error
  };
};

module.exports = {
  startOnboarding,
  getJobStatus
};
