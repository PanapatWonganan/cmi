# Deploy ระบบหลังบ้าน CMMLIFE

ระบบทั้งหมด (หน้าเว็บหลังบ้าน + API + ฐานข้อมูล SQLite) อยู่ใน **Go binary ไฟล์เดียว**
ไม่ต้องติดตั้ง Node, ไม่ต้องติดตั้งฐานข้อมูล บนเซิร์ฟเวอร์

## 1. Build

บนเครื่อง dev (ต้องมี Node + Go):

```bash
chmod +x build.sh
./build.sh linux     # ได้ dist/backoffice-linux สำหรับ VPS ทั่วไป (x86_64)
./build.sh           # หรือ build สำหรับเครื่องตัวเอง → dist/backoffice
```

## 2. ขึ้น VPS

```bash
# อัพโหลดขึ้นเซิร์ฟเวอร์
scp dist/backoffice-linux user@SERVER:/opt/cmmlife/backoffice

# บนเซิร์ฟเวอร์
ssh user@SERVER
cd /opt/cmmlife && chmod +x backoffice
PORT=8080 ./backoffice
```

รันครั้งแรกระบบจะสร้าง `data.db` (ฐานข้อมูล) และโฟลเดอร์ `uploads/` (รูป)
ข้าง binary โดยอัตโนมัติ พร้อมผู้ใช้ตั้งต้น `owner/cmmlife123`, `staff/staff123`
— **เข้าไปเปลี่ยนรหัสผ่านทันที** (เมนูมุมขวาบน)

### รันถาวรด้วย systemd

`/etc/systemd/system/cmmlife-backoffice.service`:

```ini
[Unit]
Description=CMMLIFE backoffice
After=network.target

[Service]
WorkingDirectory=/opt/cmmlife
ExecStart=/opt/cmmlife/backoffice
Environment=PORT=8080
Restart=always
User=www-data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now cmmlife-backoffice
```

## 3. โดเมน + HTTPS (nginx)

```nginx
server {
    server_name admin.cmmlife.co.th;   # ใช้โดเมนเดียวทั้งหลังบ้านและ API
    location / { proxy_pass http://127.0.0.1:8080; proxy_set_header Host $host; }
}
```

ออกใบรับรองด้วย `certbot --nginx` ตามปกติ · เมื่ออยู่หลัง HTTPS แล้ว
cookie login จะวิ่งบนช่องทางเข้ารหัสทั้งหมด

## 4. ชี้หน้าร้าน (Vercel) มาที่ API

เพิ่มหนึ่งบรรทัดใน `cmmlife-shop/index.html` ก่อน `js/api.js`:

```html
<script>window.CMM_API_BASE = 'https://admin.cmmlife.co.th'</script>
```

หน้าร้านจะดึงราคา/สต็อก/รูปสินค้า/รูปแบนเนอร์สดจากหลังบ้าน
และถ้า API ล่ม หน้าร้านยังแสดงข้อมูลสำรองใน `data.js` ได้เสมอ

## 5. สิ่งที่ต้อง backup

| อะไร | ที่ไหน |
|---|---|
| ฐานข้อมูล | `data.db` (และ `data.db-wal` ถ้ามี) |
| รูปทั้งหมด | โฟลเดอร์ `uploads/` |

สองอย่างนี้คือข้อมูลทั้งร้าน — ตั้ง cron สำรองรายวันไว้เสมอ เช่น

```bash
tar czf backup-$(date +%F).tgz data.db* uploads/
```

## อัพเดตเวอร์ชันใหม่

build ใหม่ → scp ทับ → `sudo systemctl restart cmmlife-backoffice`
(`data.db` และ `uploads/` อยู่นอก binary ไม่หายตอนอัพเดต)
