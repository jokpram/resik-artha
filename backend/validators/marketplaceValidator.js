import Joi from 'joi';

export const createProductSchema = Joi.object({
    nama_produk: Joi.string().required().messages({
        'string.empty': 'Nama produk tidak boleh kosong',
        'any.required': 'Nama produk wajib diisi'
    }),
    deskripsi: Joi.string().allow('', null).optional(),
    harga: Joi.number().positive().required().messages({
        'number.base': 'Harga harus berupa angka',
        'number.positive': 'Harga harus lebih dari 0',
        'any.required': 'Harga wajib diisi'
    }),
    stok: Joi.number().integer().min(0).required().messages({
        'number.base': 'Stok harus berupa angka',
        'number.min': 'Stok tidak boleh negatif',
        'any.required': 'Stok wajib diisi'
    })
});

export const updateProductSchema = Joi.object({
    nama_produk: Joi.string().optional(),
    deskripsi: Joi.string().allow('', null).optional(),
    harga: Joi.number().positive().optional(),
    stok: Joi.number().integer().min(0).optional()
});

export const createOrderSchema = Joi.object({
    items: Joi.array().items(
        Joi.object({
            id_produk: Joi.string().uuid().required(),
            kuantitas: Joi.number().integer().min(1).required()
        })
    ).min(1).required().messages({
        'array.min': 'Minimal satu produk harus dipilih',
        'any.required': 'Item pesanan wajib diisi'
    }),
    metode_pembayaran: Joi.string().valid('SALDO', 'COD').optional()
});

export const updateOrderStatusSchema = Joi.object({
    status: Joi.string().valid('MENUNGGU_DIPROSES', 'DIPROSES', 'SELESAI', 'DIBATALKAN').required().messages({
        'any.only': 'Status tidak valid',
        'any.required': 'Status wajib diisi'
    })
});
