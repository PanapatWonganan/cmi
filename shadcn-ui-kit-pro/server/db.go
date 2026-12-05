package main

import (
	"database/sql"
	"fmt"

	_ "modernc.org/sqlite"
)

const schema = `
CREATE TABLE IF NOT EXISTS products (
	id          TEXT PRIMARY KEY,
	sku         TEXT NOT NULL UNIQUE,
	name        TEXT NOT NULL,
	category    TEXT NOT NULL DEFAULT '',
	image_url   TEXT NOT NULL DEFAULT '',
	unit_cost   REAL NOT NULL DEFAULT 0,
	unit_price  REAL NOT NULL DEFAULT 0,
	on_hand     INTEGER NOT NULL DEFAULT 0,
	reorder     INTEGER NOT NULL DEFAULT 0,
	days_supply INTEGER NOT NULL DEFAULT 30,
	created_at  TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS customers (
	id           TEXT PRIMARY KEY,
	name         TEXT NOT NULL,
	channel      TEXT NOT NULL DEFAULT 'LINE',
	contact      TEXT NOT NULL DEFAULT '',
	contacted_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS sales (
	id          INTEGER PRIMARY KEY AUTOINCREMENT,
	product_id  TEXT NOT NULL REFERENCES products(id),
	customer_id TEXT REFERENCES customers(id),
	qty         INTEGER NOT NULL,
	unit_price  REAL NOT NULL,
	unit_cost   REAL NOT NULL,
	sold_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sales_product ON sales(product_id, sold_at);
CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id, sold_at);
`

func openDB(path string) (*sql.DB, error) {
	db, err := sql.Open("sqlite", "file:"+path+"?_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)&_pragma=foreign_keys(1)")
	if err != nil {
		return nil, err
	}
	// SQLite อนุญาตให้เขียนได้ทีละ connection
	db.SetMaxOpenConns(1)
	if _, err := db.Exec(schema); err != nil {
		return nil, fmt.Errorf("schema: %w", err)
	}
	// migration สำหรับฐานข้อมูลที่สร้างก่อนมีคอลัมน์นี้ (มีอยู่แล้วจะ error ซึ่งข้ามได้)
	_, _ = db.Exec(`ALTER TABLE products ADD COLUMN created_at TEXT NOT NULL DEFAULT ''`)
	if err := seedIfEmpty(db); err != nil {
		return nil, fmt.Errorf("seed: %w", err)
	}
	return db, nil
}

// seedIfEmpty ใส่ข้อมูลตั้งต้นรอบแรกเท่านั้น (ตาราง products ว่าง)
func seedIfEmpty(db *sql.DB) error {
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM products`).Scan(&n); err != nil {
		return err
	}
	if n > 0 {
		return nil
	}

	tx, err := db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()

	type prod struct {
		id, sku, name, cat        string
		cost, price               float64
		onHand, reorder, supply   int
	}
	products := []prod{
		{"p1", "FER-60", "Fertility Prep+ (60 แคปซูล)", "เตรียมตั้งครรภ์", 520, 1290, 84, 40, 30},
		{"p2", "CRN-30", "Cranberry PAC 36 (30 แคปซูล)", "ทางเดินปัสสาวะ", 310, 790, 35, 45, 30},
		{"p3", "PRB-30", "Probio Pro Plus+ (30 แคปซูล)", "โพรไบโอติก", 410, 990, 120, 50, 30},
		{"p4", "IRN-30", "Iron Bisglycinate (30 เม็ด)", "แร่ธาตุ", 150, 450, 26, 30, 30},
		{"p5", "D3K2-60", "Vitamin D3+K2 (60 เม็ด)", "วิตามิน", 180, 520, 95, 40, 60},
		{"p6", "MGN-60", "Magnesium Glycinate (60 เม็ด)", "แร่ธาตุ", 220, 590, 58, 30, 30},
		{"p7", "COL-14", "Collagen Peptide (14 ซอง)", "ผิวพรรณ", 480, 1190, 72, 25, 14},
		{"p8", "OMG-30", "Omega-3 Algae (30 แคปซูล)", "วิตามิน", 390, 890, 44, 20, 30},
		{"p9", "ZNC-30", "Zinc Picolinate (30 เม็ด)", "แร่ธาตุ", 120, 390, 150, 30, 30},
	}
	for _, p := range products {
		if _, err := tx.Exec(`INSERT INTO products (id, sku, name, category, unit_cost, unit_price, on_hand, reorder, days_supply)
			VALUES (?,?,?,?,?,?,?,?,?)`,
			p.id, p.sku, p.name, p.cat, p.cost, p.price, p.onHand, p.reorder, p.supply); err != nil {
			return err
		}
	}

	type cust struct {
		id, name, channel, contact string
	}
	customers := []cust{
		{"c1", "คุณนลิน วัฒนกุล", "LINE", "@nalin.w"},
		{"c2", "คุณพิมพ์ชนก ตั้งใจ", "LINE", "@pimchanok"},
		{"c3", "คุณอรทัย บุญมา", "โทร", "089-555-0123"},
		{"c4", "คุณกมลา ชูเกียรติ", "หน้าร้าน", "-"},
		{"c5", "คุณวราภรณ์ สุขใจ", "LINE", "@waraporn.s"},
		{"c6", "คุณสุชาดา แก้วใส", "LINE", "@suchada.k"},
		{"c7", "คุณเบญจวรรณ พรหมดี", "โทร", "081-555-0456"},
		{"c8", "คุณชลธิชา เรืองรอง", "LINE", "@chonthicha"},
		{"c9", "คุณมณีรัตน์ ทองดี", "หน้าร้าน", "-"},
		{"c10", "คุณปวีณา จันทร์เพ็ญ", "LINE", "@paweena.j"},
		{"c11", "คุณรุ่งนภา อินทร์แก้ว", "LINE", "@rungnapa.i"},
	}
	for _, c := range customers {
		if _, err := tx.Exec(`INSERT INTO customers (id, name, channel, contact) VALUES (?,?,?,?)`,
			c.id, c.name, c.channel, c.contact); err != nil {
			return err
		}
	}

	// ประวัติการขาย: ล่าสุดของลูกค้าแต่ละคน + รอบเก่าตามจำนวนครั้งที่เคยซื้อ
	type sale struct {
		productID  string
		customerID string // "" = ขายหน้าร้านไม่ระบุชื่อ
		qty        int
		daysAgo    int
	}
	sales := []sale{
		// ลูกค้าประจำ (orders > 1 มีประวัติรอบก่อนหน้า)
		{"p1", "c1", 1, 27}, {"p1", "c1", 1, 62}, {"p1", "c1", 1, 95},
		{"p2", "c2", 2, 55}, {"p2", "c2", 1, 110},
		{"p3", "c3", 1, 24}, {"p3", "c3", 1, 55}, {"p3", "c3", 1, 86}, {"p3", "c3", 1, 118}, {"p3", "c3", 1, 150},
		{"p5", "c4", 1, 40},
		{"p1", "c5", 2, 58}, {"p1", "c5", 2, 125}, {"p1", "c5", 1, 190}, {"p1", "c5", 1, 250},
		{"p2", "c6", 1, 26},
		{"p3", "c7", 2, 95}, {"p3", "c7", 1, 160},
		{"p6", "c8", 1, 12}, {"p6", "c8", 1, 45},
		{"p4", "c9", 1, 29},
		{"p1", "c10", 1, 8}, {"p1", "c10", 1, 38}, {"p1", "c10", 1, 68}, {"p1", "c10", 1, 99}, {"p1", "c10", 1, 130}, {"p1", "c10", 1, 160},
		{"p2", "c11", 1, 82}, {"p2", "c11", 1, 115}, {"p2", "c11", 1, 148},
		// ขายหน้าร้าน/ช่องทางอื่นใน 30 วัน (เติมให้ยอดขายสมจริง)
		{"p1", "", 12, 2}, {"p1", "", 15, 9}, {"p1", "", 14, 16}, {"p1", "", 16, 23}, {"p1", "", 2, 1},
		{"p2", "", 10, 3}, {"p2", "", 12, 10}, {"p2", "", 13, 18}, {"p2", "", 11, 27},
		{"p3", "", 14, 2}, {"p3", "", 13, 8}, {"p3", "", 14, 15}, {"p3", "", 13, 22},
		{"p4", "", 5, 3}, {"p4", "", 6, 12}, {"p4", "", 5, 20}, {"p4", "", 4, 28},
		{"p5", "", 8, 1}, {"p5", "", 9, 9}, {"p5", "", 8, 17}, {"p5", "", 7, 25},
		{"p6", "", 4, 6}, {"p6", "", 5, 13}, {"p6", "", 4, 21}, {"p6", "", 2, 28},
		// สินค้าหมุนช้า / dead stock: ขายล่าสุดนานแล้ว
		{"p7", "", 3, 71}, {"p7", "", 2, 100},
		{"p8", "", 2, 94},
		{"p9", "", 2, 63}, {"p9", "", 3, 90},
	}
	costOf := map[string][2]float64{}
	for _, p := range products {
		costOf[p.id] = [2]float64{p.cost, p.price}
	}
	for _, s := range sales {
		var cid any
		if s.customerID != "" {
			cid = s.customerID
		}
		cp := costOf[s.productID]
		if _, err := tx.Exec(`INSERT INTO sales (product_id, customer_id, qty, unit_price, unit_cost, sold_at)
			VALUES (?,?,?,?,?,?)`,
			s.productID, cid, s.qty, cp[1], cp[0], day(-s.daysAgo)); err != nil {
			return err
		}
	}

	return tx.Commit()
}
