import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const OrderItem = sequelize.define('OrderItem', {
    id_item: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    id_pesanan: {
        type: DataTypes.UUID,
        allowNull: false
    },
    id_produk: {
        type: DataTypes.UUID,
        allowNull: false
    },
    kuantitas: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1
    },
    harga_satuan: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    }
}, {
    tableName: 'item_pesanan',
    timestamps: false // We only need timestamps on Order
});

export default OrderItem;
