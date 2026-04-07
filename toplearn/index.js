import * as puppeteer from 'puppeteer';
import { SingleBar, Presets } from 'cli-progress';
import schedule from 'node-schedule';
import { connectDB } from './config/db.config.js';
import { BROWSER_CONFIG } from './config/browser.config.js';
import { Course } from './schema/course.schema.js';
import { saveToExcel } from './utils/saveToExcel.js';

async function scrapeList(page, BASE_URL) {
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });

    return page.$$eval('.course-col', (elements) =>
        elements.map((el) => {
            const timeToSeconds = (time) => {
                const [hours, minutes, seconds] = time.split(':').map(Number);
                return hours * 3600 + minutes * 60 + seconds;
            };

            const title = el.querySelector('h2 a')?.textContent.trim();
            const url = el.querySelector('h2 a')?.getAttribute('href');
            const discount = el
                .querySelector('.off-section')
                ?.textContent.trim();
            const instructor = el
                .querySelector('.detail .top a')
                ?.textContent.trim();
            const duration = el.querySelector('.time')?.textContent.trim();
            const price = el.querySelector('.price i')?.textContent.trim();

            return {
                title,
                url,
                discount: discount
                    ? parseInt(discount.match(/\d+/)?.[0] || '0')
                    : 0,
                instructor,
                duration: duration
                    ? timeToSeconds(duration.replace(/[^\d:]/g, ''))
                    : 0,
                price: price === 'رایگانـ' ? '0' : price?.replaceAll(',', ''),
            };
        })
    );
}

async function scrapeDetail(page, url, BASE_URL) {
    const fullUrl = new URL(url, BASE_URL).href;
    await page.goto(fullUrl, { waitUntil: 'domcontentloaded' });

    return page
        .evaluate(() => {
            const getSpan = (iconClass) =>
                document
                    .querySelector(`li:has(.${iconClass}) span`)
                    ?.textContent.trim() ?? '';

            return {
                videoCount: getSpan('zmdi-videocam'),
                level: getSpan('zmdi-layers'),
                status: getSpan('zmdi-info'),
                lastUpdated: getSpan('zmdi-calendar-alt'),
            };
        })
        .catch(() => ({}));
}

async function main(BASE_URL) {
    console.log(`\n🕐 Started at: ${new Date().toLocaleString()}`);

    const browser = await puppeteer.launch(BROWSER_CONFIG);
    const page = await browser.newPage();

    try {
        const list = await scrapeList(page, BASE_URL);

        const bar = new SingleBar(
            {
                format: 'Scraping |{bar}| {value}/{total} | {course}',
                barCompleteChar: '█',
                barIncompleteChar: '░',
                hideCursor: true,
            },
            Presets.shades_classic
        );

        bar.start(list.length, 0, { course: '' });

        for (const course of list) {
            if (course.url) {
                const detail = await scrapeDetail(page, course.url, BASE_URL);
                Object.assign(course, detail);
            }

            bar.increment(1, { course: course.title?.slice(0, 40) ?? '' });
        }

        bar.stop();
        await saveToExcel(list);
        const ops = list.map((course) => ({
            updateOne: {
                filter: { url: course.url },
                update: { $set: course },
                upsert: true,
            },
        }));

        const result = await Course.bulkWrite(ops);
        console.log(
            `✅ Upserted: ${result.upsertedCount} | Modified: ${result.modifiedCount}`
        );
    } catch (err) {
        console.error('❌ Error during scrape:', err.message);
    } finally {
        await browser.close();
    }
}

async function start() {
    await connectDB();

    await main('https://toplearn.com');

    schedule.scheduleJob('0 6,18 * * *', async () => {
        await main('https://toplearn.com');
    });

    console.log('\n⏳ Scheduler is running — every 12 hours (06:00 & 18:00)');
}

start();

