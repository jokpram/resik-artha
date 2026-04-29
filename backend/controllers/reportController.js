//controllers/reportController.js
import reportService from '../services/reportService.js';

const downloadReport = async (req, res, next) => {
    try {
        const { range } = req.query; // '1w', '1m', '6m', '1y'
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=laporan_setoran_${range || 'all'}.pdf`);
        await reportService.generateWasteReport(res, range);
    } catch (err) {
        next(err);
    }
};

const downloadWithdrawalReport = async (req, res, next) => {
    try {
        const { range } = req.query;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=laporan_penarikan_${range || 'all'}.pdf`);
        await reportService.generateWithdrawalReport(res, range);
    } catch (err) {
        next(err);
    }
};

const downloadOfficerWithdrawalReport = async (req, res, next) => {
    try {
        const { range } = req.query;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=laporan_penarikan_admin_${range || 'all'}.pdf`);
        // If we want to filter by the requesting officer:
        // const officerId = req.user.role === 'officer' ? req.user.id : null;
        // But usually reports are collective. Let's assume collective for now.
        await reportService.generateOfficerWithdrawalReport(res, range);
    } catch (err) {
        next(err);
    }
};

export default { downloadReport, downloadWithdrawalReport, downloadOfficerWithdrawalReport };
