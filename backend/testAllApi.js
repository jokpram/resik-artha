import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const BASE_URL = 'http://localhost:7000/api';
let userToken = '';
let adminToken = '';
let wasteTypeId = '';
let wasteRecordId = '';
let productId = '';
let orderId = '';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rand = Math.floor(Math.random() * 10000);
const emailUser = `testuser${rand}@resik.com`;
const passUser = 'password123';
const emailAdmin = 'admin@resik.com';
const passAdmin = 'admin123';

async function request(endpoint, method = 'GET', body = null, token = null, isFormData = false) {
    const headers = {};
    if (token) headers['Cookie'] = `token=${token}`; // Assuming token is in cookie or we pass Bearer. Wait, standard is Bearer or Cookie.

    // Let's pass via Authorization header or Cookie. The authMiddleware checks req.cookies.token or Bearer token.
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const options = { method, headers };

    if (body) {
        if (isFormData) {
            options.body = body;
        } else {
            headers['Content-Type'] = 'application/json';
            options.body = JSON.stringify(body);
        }
    }

    try {
        const res = await fetch(`${BASE_URL}${endpoint}`, options);
        // Let's get cookie from headers if login
        let setCookie = res.headers.get('set-cookie');
        let newToken = null;
        if (setCookie) {
            const match = setCookie.match(/token=([^;]+)/);
            if (match) newToken = match[1];
        }

        const data = await res.text();
        let parsed = null;
        try { parsed = JSON.parse(data); } catch (e) { parsed = data; }

        return { status: res.status, data: parsed, token: newToken };
    } catch (e) {
        fs.appendFileSync('test-log.txt', `Request failed for ${endpoint}: ${e.message}\n`);
        return { status: 500, data: null };
    }
}

function log(msg) {
    fs.appendFileSync('test-log.txt', msg + '\n');
    console.log(msg);
}

async function runTests() {
    if (fs.existsSync('test-log.txt')) fs.unlinkSync('test-log.txt');
    log('=== STARTING API TESTS ===\n');

    // 1. Auth Tests
    log('1. Testing Auth Endpoints...');
    let res = await request('/auth/register', 'POST', { nama: 'Test User', email: emailUser, password: passUser, no_hp: '08123456789' });
    log(`[POST /auth/register] Status: ${res.status}`);

    res = await request('/auth/login', 'POST', { email: emailUser, password: passUser });
    log(`[POST /auth/login] (User) Status: ${res.status}`);
    userToken = res.token || res.data.token;

    res = await request('/auth/login', 'POST', { email: emailAdmin, password: passAdmin, role: 'officer' });
    log(`[POST /auth/login] (Admin) Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);
    adminToken = res.token || (res.data && res.data.token);

    // 2. User/Admin Profiles
    log('\n2. Testing User Endpoints...');
    res = await request('/users/profile', 'GET', null, userToken);
    log(`[GET /users/profile] Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);

    res = await request('/users', 'GET', null, adminToken);
    log(`[GET /users] (Admin only) Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);

    // 3. Waste Types
    log('\n3. Testing Waste Types Endpoints...');
    res = await request('/waste/types', 'POST', { nama_jenis: `Kacang ${rand}`, satuan: 'Kg', nilai_per_unit: 5000 }, adminToken);
    log(`[POST /waste/types] Status: ${res.status}`);
    if (res.data && res.data.data && res.data.data.id_jenis) {
        wasteTypeId = res.data.data.id_jenis;
    }

    res = await request('/waste/types', 'GET', null, userToken);
    log(`[GET /waste/types] Status: ${res.status}`);
    if (!wasteTypeId && res.data && res.data.length > 0) {
        wasteTypeId = res.data[0].id_jenis;
    }

    // 4. Waste Records
    log('\n4. Testing Waste Records Endpoints...');
    // Create FormData for upload
    const formData = new FormData();
    const items = [{ id_jenis: wasteTypeId, berat: 2 }];
    formData.append('items', JSON.stringify(items));

    // Create a dummy text file to act as an image
    const blob = new Blob(['dummy image content'], { type: 'image/jpeg' });
    formData.append('foto', blob, 'test.jpg');

    res = await request('/waste', 'POST', formData, userToken, true);
    log(`[POST /waste] Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);

    res = await request('/waste', 'GET', null, adminToken);
    log(`[GET /waste] Status: ${res.status}`);
    if (res.data && res.data.length > 0) {
        wasteRecordId = res.data[0].id_catat;
        // Validate record
        res = await request(`/waste/${wasteRecordId}/validate`, 'PATCH', null, adminToken);
        log(`[PATCH /waste/${wasteRecordId}/validate] Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);
    }

    // 5. Withdrawal
    log('\n5. Testing Withdrawal Endpoints...');
    res = await request('/withdrawals', 'POST', { jumlah: 1000 }, userToken);
    log(`[POST /withdrawals] Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);

    res = await request('/withdrawals', 'GET', null, adminToken);
    log(`[GET /withdrawals] Status: ${res.status}`);

    // 6. Marketplace
    log('\n6. Testing Marketplace Endpoints...');
    // Add product (Admin)
    const productFormData = new FormData();
    productFormData.append('nama_produk', `Test Product ${rand}`);
    productFormData.append('harga', 10000);
    productFormData.append('stok', 10);
    productFormData.append('foto', blob, 'product.jpg');
    res = await request('/marketplace/products', 'POST', productFormData, adminToken, true);
    log(`[POST /marketplace/products] Status: ${res.status}`);

    res = await request('/marketplace/products', 'GET', null, userToken);
    log(`[GET /marketplace/products] Status: ${res.status} | Data: ${JSON.stringify(res.data)}`);
    if (res.data && res.data.length > 0) {
        productId = res.data[0].id_produk;
    }

    // Buy product (User) - might fail if balance < 10000, but we test the endpoint
    if (productId) {
        res = await request('/marketplace/orders', 'POST', { items: [{ id_produk: productId, kuantitas: 1 }] }, userToken);
        log(`[POST /marketplace/orders] Status: ${res.status} | Msg: ${res.data.message || 'OK'}`);
    }

    // Get orders
    res = await request('/marketplace/orders', 'GET', null, adminToken);
    log(`[GET /marketplace/orders] (Admin) Status: ${res.status}`);
    if (res.data && res.data.length > 0) {
        orderId = res.data[0].id_pesanan;
        res = await request(`/marketplace/orders/${orderId}/status`, 'PATCH', { status: 'DIPROSES' }, adminToken);
        log(`[PATCH /marketplace/orders/${orderId}/status] Status: ${res.status}`);
    }

    log('\n=== API TESTS COMPLETED ===');
}

runTests();
