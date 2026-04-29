//models/OfficerWithdrawal.js
import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const OfficerWithdrawal = sequelize.define('OfficerWithdrawal', {
    id_penarikan: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    id_petugas: {
        type: DataTypes.UUID,
        allowNull: false
    },
    jumlah: {
        type: DataTypes.DECIMAL(15, 2),
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('BERHASIL', 'DIBATALKAN'),
        defaultValue: 'BERHASIL'
    },
    keterangan: {
        type: DataTypes.TEXT,
        allowNull: true
    }
}, {
    tableName: 'penarikan_saldo_petugas',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

export default OfficerWithdrawal;
