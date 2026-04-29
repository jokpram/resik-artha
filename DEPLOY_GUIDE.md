# Panduan Full Deployment VPS Ubuntu (Resik Artha)

Panduan ini mencakup instalasi dari awal untuk Backend dan Frontend menggunakan Nginx, PM2, dan HTTPS (SSL).

## 1. Persiapan Server (Sekali Saja)

Login ke VPS Anda, lalu jalankan perintah berikut untuk mengupdate system dan menginstall tools yang diperlukan.

```bash
# Update Ubuntu
sudo apt update && sudo apt upgrade -y

# Install Node.js v20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install Nginx, Git, dan Certbot (SSL)
sudo apt install -y nginx git certbot python3-certbot-nginx

# Install PM2 (Process Manager untuk Backend)
sudo npm install -g pm2

# Install PostgreSQL (Jika database di VPS yang sama)
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

---

## 2. Deployment Backend
**Repo:** `https://github.com/jokpram/backend-resik-artha-bank-pencatatan-sampah`
**Domain:** `jokpram.axeoma.my.id`

### A. Clone & Install
```bash
# Buat folder project
sudo mkdir -p /var/www/resik-artha
sudo chown -R $USER:$USER /var/www/resik-artha

# Clone Repo
cd /var/www/resik-artha
git clone https://github.com/jokpram/backend-resik-artha-bank-pencatatan-sampah backend

# Masuk folder & Install
cd backend

# PENTING: Hapus node_modules bawaan Windows dan install ulang untuk Linux
rm -rf node_modules
npm install
npm rebuild bcrypt --build-from-source # Rebuild bcrypt khusus Linux
```

### B. Setup Database & Env
1. **Buat Database** (Jika belum):
   ```bash
   sudo -u postgres psql
   # Di dalam prompt PSQL:
   CREATE DATABASE resik_artha;
   CREATE USER resik_user WITH ENCRYPTED PASSWORD 'password_rahasia_anda';
   GRANT ALL PRIVILEGES ON DATABASE resik_artha TO resik_user;
   \q
   ```

2. **Setup .env**:
   Repo Anda sudah menyertakan `.env` (berdasarkan upload sebelumnya), tapi pastikan isinya benar untuk production.
   ```bash
   nano .env
   ```
   Pastikan:
   - `DB_PASSWORD`: Sesuai yang Anda buat di atas.
   - `CORS_ORIGIN`: `https://indonesiabersihindonesiasehat.axeoma.my.id` (Https penting!)

3. **Migrasi/Seed Database**:
   ```bash
   npm run seed
   ```

### C. Jalankan dengan PM2
```bash
pm2 start server.js --name "resik-backend"
pm2 save
pm2 startup
# Ikuti instruksi command yang muncul dari pm2 startup
```

### D. Setup Nginx & HTTPS Backend
1. **Copy Config Nginx**:
   Repo Anda sudah ada file `nginx_backend.conf`. Kita pakai itu.
   ```bash
   sudo cp nginx_backend.conf /etc/nginx/sites-available/resik-backend
   ```

2. **Aktifkan Config**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/resik-backend /etc/nginx/sites-enabled/
   sudo nginx -t # Cek error
   sudo systemctl restart nginx
   ```

3. **Pasang SSL (HTTPS)**:
   ```bash
   sudo certbot --nginx -d jokopram.axeoma.my.id
   ```
   Pilih opsi (2) Redirect jika ditanya, agar otomatis ke HTTPS.

---

## 3. Deployment Frontend
**Repo:** `https://github.com/jokpram/frontend-resik-artha-bank-pencatatan-sampah`
**Domain:** `indonesiabersihindonesiasehat.axeoma.my.id`

### A. Clone & Install
```bash
cd /var/www/resik-artha
git clone https://github.com/jokpram/frontend-resik-artha-bank-pencatatan-sampah frontend

cd frontend

# Hapus node_modules bawaan Windows
rm -rf node_modules
npm install
```

### B. Build Project
Sebelum build, pastikan `.env` mengarah ke backend HTTPS.
```bash
nano .env
```
Isi dengan:
```env
VITE_API_BASE_URL=https://jokopram.axeoma.my.id/api
```

Lalu jalankan build:
```bash
npm run build
```
Pastikan folder `dist` terbentuk.

### C. Setup Nginx & HTTPS Frontend
1. **Copy Config Nginx**:
   ```bash
   sudo cp nginx_frontend.conf /etc/nginx/sites-available/resik-frontend
   ```

2. **Aktifkan Config**:
   ```bash
   sudo ln -s /etc/nginx/sites-available/resik-frontend /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

3. **Pasang SSL (HTTPS)**:
   ```bash
   sudo certbot --nginx -d indonesiabersihindonesiasehat.axeoma.my.id
   ```

---

## 4. Cek Hasil
- **Frontend**: Akses `https://indonesiabersihindonesiasehat.axeoma.my.id`
- **Backend**: Cek `https://jokpram.axeoma.my.id` (Akan muncul 404 atau Cannot GET / jika di root, tapi API jalan).
- **Cek Status**: `pm2 status` untuk melihat backend berjalan.

## Troubleshooting
- Jika error `502 Bad Gateway`: Backend belum jalan. Cek `pm2 logs resik-backend`.
- Jika error `cors issue`: Pastikan .env backend `CORS_ORIGIN` sama dengan domain frontend https.
