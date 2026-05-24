import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/**
 * Utility to export data to CSV, Excel, and PDF formats.
 */

export const exportToCSV = (data, filename) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const csv = XLSX.utils.sheet_to_csv(worksheet);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.csv`;
    link.click();
};

export const exportToExcel = (data, filename) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');
    XLSX.writeFile(workbook, `${filename}.xlsx`);
};

export const exportToPDF = (data, columns, filename, title) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(title, 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 30);

    const tableData = data.map(item => columns.map(col => {
        const val = item[col.key];
        return val !== undefined && val !== null ? String(val) : '';
    }));

    autoTable(doc, {
        startY: 35,
        head: [columns.map(col => col.label)],
        body: tableData,
        headStyles: { fillColor: [59, 130, 246] }, // Blue-600
        alternateRowStyles: { fillColor: [240, 249, 255] },
        margin: { top: 35 },
    });

    doc.save(`${filename}.pdf`);
};

export const downloadReport = (format, data, columns, filename, title) => {
    // Process data to match columns for CSV/Excel
    const processedData = data.map(item => {
        const row = {};
        columns.forEach(col => {
            row[col.label] = item[col.key];
        });
        return row;
    });

    switch (format) {
        case 'csv':
            exportToCSV(processedData, filename);
            break;
        case 'excel':
            exportToExcel(processedData, filename);
            break;
        case 'pdf':
            exportToPDF(data, columns, filename, title);
            break;
        default:
            console.error('Unsupported format:', format);
    }
};
