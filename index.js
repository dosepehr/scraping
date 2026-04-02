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
        (elements, baseUrl) =>
            elements.map((el) => {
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
                return {
                    title,
                    url,
                    discount,
                    instructor,
                    duration,
                    price: formattedPrice,
                };
            }),
        BASE_URL
    );

    result.forEach((course) => console.log(course));
}

main('https://toplearn.com');

