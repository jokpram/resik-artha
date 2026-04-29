import { DataTypes } from 'sequelize';
import sequelize from '../config/database.js';

const Product = sequelize.define('Product', {
    id_produk: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
    },
    nama_produk: {
        type: DataTypes.STRING,
        allowNull: false
    },
    deskripsi: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    harga: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false
    },
    stok: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0
    },
    foto_url: {
        type: DataTypes.STRING,
        allowNull: true
    }
}, {
    tableName: 'produk',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at' // Using updated_at to track modifications
});

export default Product;
