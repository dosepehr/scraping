import * as puppeteer from 'puppeteer';
import { SingleBar, Presets } from 'cli-progress';
import { connectDB } from './config/db.config.js';
import { BROWSER_CONFIG } from './config/browser.config.js';
import { Job } from './schema/job.schema.js';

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
        }

        const bar = new SingleBar(
            {
                format: 'Saving |{bar}| {value}/{total} | {job}',
                barCompleteChar: '█',
                barIncompleteChar: '░',
                hideCursor: true,
            },
            Presets.shades_classic
        );

        bar.start(results.length, 0, { job: '' });

        const ops = results.map((job) => {
            bar.increment(1, { job: job.title?.slice(0, 40) ?? '' });
            return {
                updateOne: {
                    filter: { url: job.url },
                    update: { $set: job },
                    upsert: true,
                },
            };
        });

        bar.stop();

        const result = await Job.bulkWrite(ops);
        console.log(
            `✅ Upserted: ${result.upsertedCount} | Modified: ${result.modifiedCount}`
        );
    } catch (err) {
        console.error('❌ Error during scrape:', err.message);
    } finally {
        await browser.close();
    }
};

const start = async () => {
    await connectDB();
    await main('https://jobinja.ir/jobs', 3);
};

start();

