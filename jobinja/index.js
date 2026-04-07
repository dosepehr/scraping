import * as puppeteer from 'puppeteer';
import { SingleBar, Presets } from 'cli-progress';
import { connectDB } from './config/db.config.js';
import { BROWSER_CONFIG } from './config/browser.config.js';

const scrapeJobs = async (page, url) => {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    return page.$$eval('.c-jobListView__item', (elements) =>
        elements.map((el) => {
            const metaItems = el.querySelectorAll('.c-jobListView__metaItem');
            return {
                title: el
                    .querySelector('.c-jobListView__titleLink')
                    ?.textContent.trim(),
                url: el.querySelector('.c-jobListView__titleLink')?.href,
                postedAt: el
                    .querySelector('.c-jobListView__passedDays')
                    ?.textContent.trim(),
                company: metaItems[0]
                    ?.querySelector('span')
                    ?.textContent.trim(),
                location: metaItems[1]
                    ?.querySelector('span')
                    ?.textContent.trim(),
                contractType: metaItems[2]
                    ?.querySelector('span > span')
                    ?.textContent.trim(),
            };
        })
    );
};
const main = async (BASE_URL, pagesCount = 3) => {
    console.log(`\n🕐 Started at: ${new Date().toLocaleString()}`);

    const browser = await puppeteer.launch(BROWSER_CONFIG);
    const page = await browser.newPage();

    try {
        const results = [];

        for (let i = 1; i <= pagesCount; i++) {
            const url = i === 1 ? BASE_URL : `${BASE_URL}?page=${i}`;
            const jobs = await scrapeJobs(page, url);
            results.push(...jobs);
            console.log(`✅ Page scraped: ${url} (${jobs.length} jobs)`);
        }

        console.log(`\nTotal: ${results.length} jobs`);
        console.log(results);
    } catch (err) {
        console.error('❌ Error during scrape:', err.message);
    } finally {
        await browser.close();
    }
};

const start = async () => {
    await connectDB();
    await main('https://jobinja.ir/jobs',3);
};

start();

