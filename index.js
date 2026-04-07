import * as puppeteer from 'puppeteer';
import { SingleBar, Presets } from 'cli-progress';

const BROWSER_CONFIG = {
    executablePath:
        '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
};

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
    const browser = await puppeteer.launch(BROWSER_CONFIG);
    const page = await browser.newPage();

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
    console.log('\nDone!');

    await browser.close();
}

main('https://toplearn.com');

