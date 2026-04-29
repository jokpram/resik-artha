//services/reportService.js
import PDFDocument from 'pdfkit';
import { WasteRecord } from '../models/index.js';

const generateWasteReport = async (res, range) => {
    let whereClause = {};

    if (range) {
        const now = new Date();
        let past = new Date();
        if (range === '1w') past.setDate(now.getDate() - 7);
        else if (range === '1m') past.setMonth(now.getMonth() - 1);
        else if (range === '6m') past.setMonth(now.getMonth() - 6);
        else if (range === '1y') past.setFullYear(now.getFullYear() - 1);

        const { Op } = await import('sequelize');
        whereClause.created_at = { [Op.gte]: past };
    }

    const records = await WasteRecord.findAll({
        where: whereClause,
        include: ['pengguna', 'jenis_sampah'],
        order: [['created_at', 'DESC']]
    });

    // Calculate Total and Commission
    const totalValue = records.reduce((sum, r) => sum + parseFloat(r.total_nilai), 0);
    const adminCommission = totalValue * 0.05;

    const doc = new PDFDocument({ margin: 50 });

    // Header
    doc.fontSize(20).text('Laporan Setoran Sampah - Resik Artha', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'right' });
    if (range) doc.text(`Filter: ${range}`, { align: 'right' });
    doc.moveDown();

    // Summary
    doc.fontSize(12).font('Helvetica-Bold');
    doc.text(`Total Nilai Transaksi: Rp ${totalValue.toLocaleString('id-ID')}`);
    doc.text(`Estimasi Keuntungan Admin (5%): Rp ${adminCommission.toLocaleString('id-ID')}`);
    doc.moveDown();

    // Table Header
    const tableTop = 220;
    const itemX = 50;
    const dateX = 100;
    const userX = 200;
    const typeX = 300;
    const weightX = 380;
    const valueX = 450;

    doc.font('Helvetica-Bold');
    doc.text('No', itemX, tableTop);
    doc.text('Tanggal', dateX, tableTop);
    doc.text('Nasabah', userX, tableTop);
    doc.text('Jenis', typeX, tableTop);
    doc.text('Berat', weightX, tableTop);
    doc.text('Nilai (Rp)', valueX, tableTop);

    doc.moveTo(itemX, tableTop + 15).lineTo(550, tableTop + 15).stroke();

    let y = tableTop + 25;
    doc.font('Helvetica');

    records.forEach((record, i) => {
        if (y > 700) {
            doc.addPage();
            y = 50;
        }

        const date = new Date(record.created_at).toLocaleString('id-ID');
        const userName = record.pengguna ? record.pengguna.nama : 'Unknown';
        const typeName = record.jenis_sampah ? record.jenis_sampah.nama_jenis : '-';

        doc.text(i + 1, itemX, y);
        doc.text(date, dateX, y);
        doc.text(userName, userX, y, { width: 90, ellipsis: true });
        doc.text(typeName, typeX, y);
        doc.text(`${record.berat} kg`, weightX, y);
        doc.text(parseFloat(record.total_nilai).toLocaleString('id-ID'), valueX, y);

        y += 20;
    });

    doc.pipe(res);
    doc.end();
};

const generateWithdrawalReport = async (res, range) => {
    let whereClause = {};

    if (range) {
        const now = new Date();
        let past = new Date();
        if (range === '1w') past.setDate(now.getDate() - 7);
        else if (range === '1m') past.setMonth(now.getMonth() - 1);
        else if (range === '6m') past.setMonth(now.getMonth() - 6);
        else if (range === '1y') past.setFullYear(now.getFullYear() - 1);

        const { Op } = await import('sequelize');
        whereClause.created_at = { [Op.gte]: past };
    }

    const { Withdrawal } = await import('../models/index.js');
    const records = await Withdrawal.findAll({
        where: whereClause,
        include: ['pengguna'],
        order: [['created_at', 'DESC']]
    });

    const doc = new PDFDocument({ margin: 50 });

    // Header
    doc.fontSize(20).text('Laporan Penarikan Saldo - Resik Artha', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'right' });
    doc.moveDown();

    // Table Header
    const tableTop = 150;
    const itemX = 50;
    const dateX = 100;
    const userX = 200;
    const amountX = 350;
    const statusX = 450;

    doc.font('Helvetica-Bold');
    doc.text('No', itemX, tableTop);
    doc.text('Tanggal', dateX, tableTop);
    doc.text('Nasabah', userX, tableTop);
    doc.text('Jumlah (Rp)', amountX, tableTop);
    doc.text('Status', statusX, tableTop);

    doc.moveTo(itemX, tableTop + 15).lineTo(550, tableTop + 15).stroke();

    let y = tableTop + 25;
    doc.font('Helvetica');

    records.forEach((record, i) => {
        if (y > 700) {
            doc.addPage();
            y = 50;
        }

        const date = new Date(record.created_at).toLocaleString('id-ID');
        const userName = record.pengguna ? record.pengguna.nama : 'Unknown';

        doc.text(i + 1, itemX, y);
        doc.text(date, dateX, y);
        doc.text(userName, userX, y, { width: 140, ellipsis: true });
        doc.text(parseFloat(record.jumlah).toLocaleString('id-ID'), amountX, y);
        doc.text(record.status, statusX, y);

        y += 20;
    });

    doc.pipe(res);
    doc.end();
};

const generateOfficerWithdrawalReport = async (res, range, officerId = null) => {
    let whereClause = {};

    if (range && range !== 'all') {
        const now = new Date();
        let past = new Date();
        if (range === '1w') past.setDate(now.getDate() - 7);
        else if (range === '1m') past.setMonth(now.getMonth() - 1);
        else if (range === '6m') past.setMonth(now.getMonth() - 6);
        else if (range === '1y') past.setFullYear(now.getFullYear() - 1);

        const { Op } = await import('sequelize');
        whereClause.created_at = { [Op.gte]: past };
    }

    if (officerId) {
        whereClause.id_petugas = officerId;
    }

    const { OfficerWithdrawal, Officer } = await import('../models/index.js');
    const records = await OfficerWithdrawal.findAll({
        where: whereClause,
        include: [{ model: Officer, as: 'petugas' }],
        order: [['created_at', 'DESC']]
    });

    const doc = new PDFDocument({ margin: 50 });

    // Header
    doc.fontSize(20).text('Laporan Penarikan Saldo Admin - Resik Artha', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'right' });
    doc.moveDown();

    // Table Header
    const tableTop = 150;
    const itemX = 50;
    const dateX = 100;
    const officerX = 200;
    const amountX = 350;
    const statusX = 450;

    doc.font('Helvetica-Bold');
    doc.text('No', itemX, tableTop);
    doc.text('Tanggal', dateX, tableTop);
    doc.text('Admin/Petugas', officerX, tableTop);
    doc.text('Jumlah (Rp)', amountX, tableTop);
    doc.text('Status', statusX, tableTop);

    doc.moveTo(itemX, tableTop + 15).lineTo(550, tableTop + 15).stroke();

    let y = tableTop + 25;
    doc.font('Helvetica');

    records.forEach((record, i) => {
        if (y > 700) {
            doc.addPage();
            y = 50;
        }

        const date = new Date(record.created_at).toLocaleString('id-ID');
        const officerName = record.petugas ? record.petugas.nama_petugas : 'Unknown';

        doc.text(i + 1, itemX, y);
        doc.text(date, dateX, y);
        doc.text(officerName, officerX, y, { width: 140, ellipsis: true });
        doc.text(parseFloat(record.jumlah).toLocaleString('id-ID'), amountX, y);
        doc.text(record.status, statusX, y);

        y += 20;
    });

    doc.pipe(res);
    doc.end();
};

export default { generateWasteReport, generateWithdrawalReport, generateOfficerWithdrawalReport };
