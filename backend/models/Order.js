import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Order = sequelize.define('Order', {
    id_pesanan: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    id_pengguna: {
        type: DataTypes.UUID,
        allowNull: false
    },
    total_harga: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    status: {
        type: DataTypes.ENUM('MENUNGGU_DIPROSES', 'DIPROSES', 'SELESAI', 'DIBATALKAN'),
        allowNull: false,
        defaultValue: 'MENUNGGU_DIPROSES'
    },
    metode_pembayaran: {
        type: DataTypes.ENUM('SALDO', 'COD'),
        allowNull: false,
        defaultValue: 'SALDO'
    }
}, {
    tableName: 'pesanan',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

export default Order;
