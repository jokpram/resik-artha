import bcrypt from 'bcryptjs';
import { Officer } from '../models/index.js';
import logger from '../utils/logger.js';
import sequelize from '../config/database.js';

const seedAdmin = async () => {
    try {
        await sequelize.authenticate();
        logger.info('Database connection established for admin seeder.');

        const officerEmail = 'admin@resik.com';
        const officerExists = await Officer.findOne({ where: { email: officerEmail } });

        if (!officerExists) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            await Officer.create({
                nama_petugas: 'Petugas Utama',
                email: officerEmail,
                password: hashedPassword,
                no_hp: '088267006118'
            });
            logger.info('Default Officer created: admin@resik.com / admin123');
        } else {
            logger.info('Admin officer already exists.');
        }

        process.exit(0);
    } catch (err) {
        logger.error('Admin seeding error:', err);
        process.exit(1);
    }
};

seedAdmin();
