//controllers/authController.js
import authService from '../services/authService.js';
import { registerSchema, loginSchema } from '../validators/authValidator.js';

const register = async (req, res, next) => {
    try {
        const { error } = registerSchema.validate(req.body);
        if (error) return res.status(400).json({ message: error.details[0].message });

        const user = await authService.registerUser(req.body);
        // Auto login or just return success?
        res.status(201).json({ message: 'User registered successfully', userId: user.id_pengguna });
    } catch (err) {
        next(err);
    }
};

const login = async (req, res, next) => {
    try {
        const { error } = loginSchema.validate(req.body);
        if (error) return res.status(400).json({ message: error.details[0].message });

        const { email, password, role } = req.body;
        // role is optional, defaults to user. Or we can try both tables.
        // Requirement says "User and Officer tables are separate".
        // "Separate login"? No, "Petugas Login saja".
        // I will check a 'role' param or try User first then Officer.

        let user;
        let userRole = 'user';

        // Simplistic approach: Try User, if fail and role=='officer', try Officer?
        // Proper way: "role" field in login body?
        if (role === 'petugas' || role === 'officer') {
            user = await authService.loginOfficer(email, password);
            userRole = 'officer';
        } else {
            user = await authService.loginUser(email, password);
        }

        const { accessToken, refreshToken } = authService.generateTokens(user, userRole);

        // Set Cookies
        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 15 * 60 * 1000 // 15 mins
        });

        res.cookie('refreshToken', refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        // Set Session
        // req.session.user = { id: userRole === 'user' ? user.id_pengguna : user.id_petugas, role: userRole };
        // Need to save session explicitly sometimes or let it auto-save
        // "Session stored inside Postgres"

        req.session.userId = userRole === 'user' ? user.id_pengguna : user.id_petugas;
        req.session.role = userRole;

        res.json({ message: 'Login successful', role: userRole, token: accessToken });
    } catch (err) {
        next(err);
    }
};

const logout = (req, res) => {
    res.clearCookie('accessToken');
    res.clearCookie('refreshToken');
    req.session.destroy();
    res.json({ message: 'Logged out successfully' });
};

const getMe = async (req, res) => {
    // Data comes from req.user (JWT) or req.session
    // Requirement: "auth/me reading data from session & JWT"
    // We can return the combined state
    if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

    let userData = { ...req.user };

    // Fetch fresh balance if needed, or rely on token payload if it had it (it doesn't).
    // Better to fetch from DB for accurate balance display
    if (req.user.role === 'officer') {
        const { Officer } = await import('../models/index.js');
        const officer = await Officer.findByPk(req.user.id);
        if (officer) {
            userData.saldo = officer.saldo;
        }
    }

    res.json({
        user: userData,
        session: req.session ? { userId: req.session.userId, role: req.session.role } : null
    });
};

const withdrawOfficer = async (req, res, next) => {
    const transaction = await (await import('../config/database.js')).default.transaction();
    try {
        if (req.user.role !== 'officer') {
            await transaction.rollback();
            return res.status(403).json({ message: 'Forbidden' });
        }

        const { Officer, OfficerWithdrawal } = await import('../models/index.js');
        const officer = await Officer.findByPk(req.user.id, { transaction, lock: transaction.LOCK.UPDATE });

        if (!officer) {
            await transaction.rollback();
            return res.status(404).json({ message: 'Officer not found' });
        }

        const { jumlah } = req.body;
        const currentSaldo = parseFloat(officer.saldo || 0);

        if (!jumlah || parseFloat(jumlah) <= 0) {
            await transaction.rollback();
            return res.status(400).json({ message: 'Masukkan nominal yang valid' });
        }

        if (parseFloat(jumlah) > currentSaldo) {
            await transaction.rollback();
            return res.status(400).json({ message: 'Saldo tidak mencukupi' });
        }

        // Create withdrawal record
        await OfficerWithdrawal.create({
            id_petugas: officer.id_petugas,
            jumlah: parseFloat(jumlah),
            status: 'BERHASIL'
        }, { transaction });

        // Update balance
        officer.saldo = currentSaldo - parseFloat(jumlah);
        await officer.save({ transaction });

        await transaction.commit();
        res.json({ message: 'Penarikan berhasil', amount: parseFloat(jumlah) });
    } catch (err) {
        await transaction.rollback();
        next(err);
    }
};

const getOfficerWithdrawals = async (req, res, next) => {
    try {
        if (req.user.role !== 'officer') return res.status(403).json({ message: 'Forbidden' });

        const { OfficerWithdrawal } = await import('../models/index.js');
        const records = await OfficerWithdrawal.findAll({
            where: { id_petugas: req.user.id },
            order: [['created_at', 'DESC']]
        });
        res.json(records);
    } catch (err) {
        next(err);
    }
};

export default {
    register,
    login,
    logout,
    getMe,
    withdrawOfficer,
    getOfficerWithdrawals
};
