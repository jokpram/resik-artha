import { Product, Order, OrderItem, User } from '../models/index.js';
import { createProductSchema, updateProductSchema, createOrderSchema, updateOrderStatusSchema } from '../validators/marketplaceValidator.js';
import sequelize from '../config/database.js';
import { Op } from 'sequelize';

// --- PRODUCT MANAGEMENT ---

export const getProducts = async (req, res, next) => {
    try {
        const { search } = req.query;
        let whereClause = {};

        if (search) {
            whereClause.nama_produk = {
                [Op.iLike]: `%${search}%`
            };
        }

        // Only show available products to users, but admin sees all
        if (req.user && req.user.role === 'user') {
            whereClause.stok = { [Op.gt]: 0 };
        }

        const products = await Product.findAll({
            where: whereClause,
            order: [['created_at', 'DESC']]
        });

        console.log(`[getProducts] role: ${req.user ? req.user.role : 'none'}, where:`, JSON.stringify(whereClause), `found: ${products.length} products`);

        res.json(products);
    } catch (err) {
        next(err);
    }
};

export const getProductById = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }
        res.json(product);
    } catch (err) {
        next(err);
    }
};

export const createProduct = async (req, res, next) => {
    try {
        const { error } = createProductSchema.validate(req.body);
        if (error) return res.status(400).json({ message: error.details[0].message });

        const productData = { ...req.body };
        if (req.file) {
            productData.foto_url = req.file.filename;
        }

        const product = await Product.create(productData);
        res.status(201).json({ message: 'Produk berhasil ditambahkan', data: product });
    } catch (err) {
        next(err);
    }
};

export const updateProduct = async (req, res, next) => {
    try {
        const { error } = updateProductSchema.validate(req.body);
        if (error) return res.status(400).json({ message: error.details[0].message });

        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }

        const productData = { ...req.body };
        if (req.file) {
            productData.foto_url = req.file.filename;
        }

        await product.update(productData);
        res.json({ message: 'Produk berhasil diperbarui', data: product });
    } catch (err) {
        next(err);
    }
};

export const deleteProduct = async (req, res, next) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.status(404).json({ message: 'Produk tidak ditemukan' });
        }

        // Could also check if product is used in any orders to prevent deletion
        const hasOrders = await OrderItem.count({ where: { id_produk: req.params.id } });
        if (hasOrders > 0) {
            return res.status(400).json({ message: 'Tidak dapat menghapus produk karena sedang/sudah dipesan. Set stok ke 0 jika tidak ingin dijual.' });
        }

        await product.destroy();
        res.json({ message: 'Produk berhasil dihapus' });
    } catch (err) {
        next(err);
    }
};

// --- ORDER MANAGEMENT ---

export const createOrder = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { error } = createOrderSchema.validate(req.body);
        if (error) {
            await t.rollback();
            return res.status(400).json({ message: error.details[0].message });
        }

        const { items, metode_pembayaran = 'SALDO' } = req.body;
        const userId = req.user.id;
        const user = await User.findByPk(userId, { transaction: t, lock: true });

        if (!user) {
            await t.rollback();
            return res.status(404).json({ message: 'User tidak ditemukan' });
        }

        let totalHarga = 0;
        const orderItems = [];

        // Verify products and calculate total
        for (const item of items) {
            const product = await Product.findByPk(item.id_produk, { transaction: t, lock: true });

            if (!product) {
                await t.rollback();
                return res.status(404).json({ message: `Produk dengan ID ${item.id_produk} tidak ditemukan` });
            }

            if (product.stok < item.kuantitas) {
                await t.rollback();
                return res.status(400).json({ message: `Stok produk ${product.nama_produk} tidak mencukupi. Tersisa: ${product.stok}` });
            }

            const itemTotal = parseFloat(product.harga) * item.kuantitas;
            totalHarga += itemTotal;

            orderItems.push({
                id_produk: product.id_produk,
                kuantitas: item.kuantitas,
                harga_satuan: product.harga
            });

            // Decrease stock
            await product.update({ stok: product.stok - item.kuantitas }, { transaction: t });
        }

        // Check user balance only if paying with SALDO
        if (metode_pembayaran === 'SALDO') {
            if (parseFloat(user.saldo) < totalHarga) {
                await t.rollback();
                return res.status(400).json({ message: 'Saldo tidak mencukupi untuk melakukan pembelian ini' });
            }
            // Deduct user balance
            await user.update({ saldo: parseFloat(user.saldo) - totalHarga }, { transaction: t });
        }

        // Create Order
        const order = await Order.create({
            id_pengguna: userId,
            total_harga: totalHarga,
            status: 'MENUNGGU_DIPROSES',
            metode_pembayaran
        }, { transaction: t });

        // Create Order Items
        const itemsToCreate = orderItems.map(item => ({
            ...item,
            id_pesanan: order.id_pesanan
        }));

        await OrderItem.bulkCreate(itemsToCreate, { transaction: t });

        await t.commit();
        res.status(201).json({ message: 'Pesanan berhasil dibuat', data: order });

    } catch (err) {
        await t.rollback();
        next(err);
    }
};

export const getMyOrders = async (req, res, next) => {
    try {
        const userId = req.user.id;
        const orders = await Order.findAll({
            where: { id_pengguna: userId },
            include: [{
                model: OrderItem,
                as: 'items',
                include: [{
                    model: Product,
                    as: 'produk',
                    attributes: ['nama_produk', 'foto_url']
                }]
            }],
            order: [['created_at', 'DESC']]
        });

        res.json(orders);
    } catch (err) {
        next(err);
    }
};

export const getAllOrders = async (req, res, next) => {
    try {
        const orders = await Order.findAll({
            include: [
                {
                    model: User,
                    as: 'pengguna',
                    attributes: ['nama', 'email', 'dusun', 'rt', 'alamat', 'no_hp']
                },
                {
                    model: OrderItem,
                    as: 'items',
                    include: [{
                        model: Product,
                        as: 'produk',
                        attributes: ['nama_produk', 'foto_url']
                    }]
                }
            ],
            order: [['created_at', 'DESC']]
        });

        res.json(orders);
    } catch (err) {
        next(err);
    }
};

export const updateOrderStatus = async (req, res, next) => {
    const t = await sequelize.transaction();
    try {
        const { error } = updateOrderStatusSchema.validate(req.body);
        if (error) {
            await t.rollback();
            return res.status(400).json({ message: error.details[0].message });
        }

        const { id } = req.params;
        const { status } = req.body;

        const order = await Order.findByPk(id, { transaction: t });
        if (!order) {
            await t.rollback();
            return res.status(404).json({ message: 'Pesanan tidak ditemukan' });
        }

        // If cancelling, refund balance and restock
        if (status === 'DIBATALKAN' && order.status !== 'DIBATALKAN') {
            if (order.metode_pembayaran === 'SALDO') {
                const user = await User.findByPk(order.id_pengguna, { transaction: t });
                if (user) {
                    await user.update({ saldo: parseFloat(user.saldo) + parseFloat(order.total_harga) }, { transaction: t });
                }
            }

            const items = await OrderItem.findAll({ where: { id_pesanan: order.id_pesanan }, transaction: t });
            for (const item of items) {
                const product = await Product.findByPk(item.id_produk, { transaction: t, lock: true });
                if (product) {
                    await product.update({ stok: product.stok + item.kuantitas }, { transaction: t });
                }
            }
        }

        await order.update({ status }, { transaction: t });
        await t.commit();

        res.json({ message: `Status pesanan berhasil diperbarui menjadi ${status}`, data: order });
    } catch (err) {
        await t.rollback();
        next(err);
    }
};
