import User from './User.js';
import Officer from './Officer.js';
import WasteType from './WasteType.js';
import WasteRecord from './WasteRecord.js';
import History from './History.js';
import Withdrawal from './Withdrawal.js';
import OfficerWithdrawal from './OfficerWithdrawal.js';
import Product from './Product.js';
import Order from './Order.js';
import OrderItem from './OrderItem.js';

// Associations
WasteRecord.belongsTo(User, { foreignKey: 'id_pengguna', as: 'pengguna' });
User.hasMany(WasteRecord, { foreignKey: 'id_pengguna', as: 'records' });

WasteRecord.belongsTo(Officer, { foreignKey: 'id_petugas', as: 'petugas' });
Officer.hasMany(WasteRecord, { foreignKey: 'id_petugas', as: 'records' });

WasteRecord.belongsTo(WasteType, { foreignKey: 'id_jenis', as: 'jenis_sampah' });
WasteType.hasMany(WasteRecord, { foreignKey: 'id_jenis', as: 'records' });

History.belongsTo(WasteRecord, { foreignKey: 'id_catat', as: 'pencatatan' });
WasteRecord.hasMany(History, { foreignKey: 'id_catat', as: 'riwayat' });

Withdrawal.belongsTo(User, { foreignKey: 'id_pengguna', as: 'pengguna' });
User.hasMany(Withdrawal, { foreignKey: 'id_pengguna', as: 'withdrawals' });

Withdrawal.belongsTo(Officer, { foreignKey: 'id_petugas', as: 'petugas' });
Officer.hasMany(Withdrawal, { foreignKey: 'id_petugas', as: 'withdrawals' });

OfficerWithdrawal.belongsTo(Officer, { foreignKey: 'id_petugas', as: 'petugas' });
Officer.hasMany(OfficerWithdrawal, { foreignKey: 'id_petugas', as: 'officerWithdrawals' });

// Marketplace Associations
Order.belongsTo(User, { foreignKey: 'id_pengguna', as: 'pengguna' });
User.hasMany(Order, { foreignKey: 'id_pengguna', as: 'orders' });

OrderItem.belongsTo(Order, { foreignKey: 'id_pesanan', as: 'pesanan' });
Order.hasMany(OrderItem, { foreignKey: 'id_pesanan', as: 'items' });

OrderItem.belongsTo(Product, { foreignKey: 'id_produk', as: 'produk' });
Product.hasMany(OrderItem, { foreignKey: 'id_produk', as: 'orderItems' });


export {
    User,
    Officer,
    WasteType,
    WasteRecord,
    History,
    Withdrawal,
    OfficerWithdrawal,
    Product,
    Order,
    OrderItem
};
