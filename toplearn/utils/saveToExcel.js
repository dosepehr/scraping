import ExcelJS from 'exceljs';

export async function saveToExcel(list) {
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Courses');

    ws.columns = [
        { header: 'عنوان', key: 'title' },
        { header: 'URL', key: 'url' },
        { header: 'مدرس', key: 'instructor' },
        { header: 'قیمت', key: 'price' },
        { header: 'تخفیف', key: 'discount' },
        { header: 'مدت (ثانیه)', key: 'duration' },
        { header: 'تعداد ویدیو', key: 'videoCount' },
        { header: 'سطح', key: 'level' },
        { header: 'وضعیت', key: 'status' },
        { header: 'آخرین بروزرسانی', key: 'lastUpdated' },
    ];

    ws.addRows(list);
    await wb.xlsx.writeFile('courses.xlsx');
    console.log('📊 Excel saved: courses.xlsx');
}

