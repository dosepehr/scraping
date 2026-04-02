import * as puppeteer from 'puppeteer';

async function main(BASE_URL) {
    const browser = await puppeteer.launch({
        executablePath:
            '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
        headless: false,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    const page = await browser.newPage();
    await page.goto(BASE_URL, {
        waitUntil: 'domcontentloaded',
    });

    const result = await page.$$eval(
        '.course-col',
        (elements) =>
            elements.map((el) => {
                const timeToSeconds = (time) => {
                    const [hours, minutes, seconds] = time
                        .split(':')
                        .map(Number);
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

                const formattedPrice =
                    price == 'رایگانـ' ? '0' : price.replaceAll(',', '');

                const formattedDiscount = discount
                    ? parseInt(discount.match(/\d+/)?.[0] || '0')
                    : 0;

                return {
                    title,
                    url,
                    discount: formattedDiscount,
                    instructor,
                    duration: duration
                        ? timeToSeconds(duration.replace(/[^\d:]/g, ''))
                        : 0,
                    price: formattedPrice,
                };
            }),
        BASE_URL
    );

    result.forEach((course) => console.log(course));
}

main('https://toplearn.com');

