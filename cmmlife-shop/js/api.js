/* ==========================================================================
   CMMLIFE · ตัวเชื่อมระบบหลังบ้าน (Go API)
   - ดึงราคา/สต็อก/รูปสินค้า และรูปหน้าเว็บ (hero, promo, about) จากหลังบ้าน
   - ถ้า API ปิดอยู่หรือออนไลน์ไม่ได้: ใช้ข้อมูลใน data.js ตามเดิมทุกอย่าง
   - ตั้งค่า endpoint ตอน deploy จริงได้ด้วย window.CMM_API_BASE ก่อนโหลดไฟล์นี้
   ========================================================================== */

(function () {
  const API =
    window.CMM_API_BASE !== undefined
      ? window.CMM_API_BASE
      : (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
        ? 'http://localhost:8080'
        : ''; // โปรดักชันต้องตั้ง window.CMM_API_BASE เอง

  CMM.site = {}; // รูปหน้าเว็บตาม slot: hero / promo / about

  /* จับคู่สินค้าหน้าบ้านกับหลังบ้านด้วยชื่อ (ตัดวงเล็บ/ช่องว่างออกก่อนเทียบ) */
  const norm = (s) => String(s).toLowerCase().replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();

  CMM.ready = (async () => {
    if (!API) return;
    try {
      const [products, images] = await Promise.all([
        fetch(API + '/api/public/products').then((r) => (r.ok ? r.json() : null)),
        fetch(API + '/api/public/site-images').then((r) => (r.ok ? r.json() : null)),
      ]);

      if (images) {
        for (const [slot, url] of Object.entries(images)) {
          if (url) CMM.site[slot] = API + url;
        }
      }

      if (Array.isArray(products)) {
        for (const p of CMM.products) {
          const m = products.find((a) => norm(a.name) === norm(p.name));
          if (!m) continue;
          if (m.unitPrice > 0) p.price = m.unitPrice;
          if (typeof m.onHand === 'number') p.stock = m.onHand;
          if (m.imageUrl) p.image = API + m.imageUrl;
        }
      }
    } catch (_) {
      /* ออฟไลน์ / API ยังไม่เปิด — หน้าเว็บทำงานด้วยข้อมูลเดิม */
    }
  })();
})();
