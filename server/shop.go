package main

import (
	"net/http"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---- Stock domain ----

type Product struct {
	ID         string  `json:"id"`
	SKU        string  `json:"sku"`
	Name       string  `json:"name"`
	Category   string  `json:"category"`
	ImageURL   string  `json:"imageUrl,omitempty"`
	UnitCost   float64 `json:"unitCost"`  // ต้นทุนต่อหน่วย
	UnitPrice  float64 `json:"unitPrice"` // ราคาขายต่อหน่วย
	OnHand     int     `json:"onHand"`
	Reorder    int     `json:"reorder"`      // จุดสั่งซื้อซ้ำ
	DaysSupply int     `json:"daysSupply"`   // วิตามิน 1 ชิ้นกินได้กี่วัน
	Sold30     int     `json:"sold30"`       // ขายใน 30 วัน
	LastSale   string  `json:"lastSale"`     // YYYY-MM-DD
}

type StockRow struct {
	Product
	StockValue    float64 `json:"stockValue"`
	MarginPct     float64 `json:"marginPct"`
	Revenue30     float64 `json:"revenue30"`
	Profit30      float64 `json:"profit30"`
	DaysSinceSale int     `json:"daysSinceSale"`
	CoverDays     int     `json:"coverDays"` // สต็อกพอขายอีกกี่วัน (-1 = ไม่มียอดขาย)
	Status        string  `json:"status"`    // ok | low | dead
}

type StockSummary struct {
	StockValue    float64 `json:"stockValue"`
	Revenue30     float64 `json:"revenue30"`
	COGS30        float64 `json:"cogs30"`
	GrossProfit30 float64 `json:"grossProfit30"`
	MarginPct     float64 `json:"marginPct"`
	DeadCount     int     `json:"deadCount"`
	DeadValue     float64 `json:"deadValue"`
	LowCount      int     `json:"lowCount"`
	SKUCount      int     `json:"skuCount"`
}

// ---- CRM domain ----

type Customer struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Channel     string `json:"channel"` // LINE / โทร / หน้าร้าน
	Contact     string `json:"contact"`
	ProductID   string `json:"productId"`
	Qty         int    `json:"qty"`
	LastOrder   string `json:"lastOrder"` // YYYY-MM-DD
	Orders      int    `json:"orders"`    // จำนวนครั้งที่ซื้อ
	TotalSpent  float64 `json:"totalSpent"`
	ContactedAt string `json:"contactedAt,omitempty"` // ติดตามล่าสุด
}

type CustomerRow struct {
	Customer
	ProductName string `json:"productName"`
	RunOutDate  string `json:"runOutDate"`
	DaysLeft    int    `json:"daysLeft"` // ติดลบ = หมดไปแล้ว X วัน
	Status      string `json:"status"`   // ok | due | risk | contacted
}

type CRMSummary struct {
	Customers  int     `json:"customers"`
	RepeatPct  float64 `json:"repeatPct"`
	DueCount   int     `json:"dueCount"`
	RiskCount  int     `json:"riskCount"`
	Contacted7 int     `json:"contacted7"` // ติดตามแล้วใน 7 วัน
}

// ---- Store ----

type ShopStore struct {
	mu        sync.RWMutex
	products  []Product
	customers []Customer
}

func day(offset int) string { return time.Now().AddDate(0, 0, offset).Format("2006-01-02") }

func seedShop() *ShopStore {
	return &ShopStore{
		products: []Product{
			{ID: "p1", SKU: "FER-60", Name: "Fertility Prep+ (60 แคปซูล)", Category: "เตรียมตั้งครรภ์", UnitCost: 520, UnitPrice: 1290, OnHand: 84, Reorder: 40, DaysSupply: 30, Sold30: 62, LastSale: day(-1)},
			{ID: "p2", SKU: "CRN-30", Name: "Cranberry PAC 36 (30 แคปซูล)", Category: "ทางเดินปัสสาวะ", UnitCost: 310, UnitPrice: 790, OnHand: 35, Reorder: 45, DaysSupply: 30, Sold30: 48, LastSale: day(0)},
			{ID: "p3", SKU: "PRB-30", Name: "Probio Pro Plus+ (30 แคปซูล)", Category: "โพรไบโอติก", UnitCost: 410, UnitPrice: 990, OnHand: 120, Reorder: 50, DaysSupply: 30, Sold30: 55, LastSale: day(-2)},
			{ID: "p4", SKU: "IRN-30", Name: "Iron Bisglycinate (30 เม็ด)", Category: "แร่ธาตุ", UnitCost: 150, UnitPrice: 450, OnHand: 26, Reorder: 30, DaysSupply: 30, Sold30: 21, LastSale: day(-3)},
			{ID: "p5", SKU: "D3K2-60", Name: "Vitamin D3+K2 (60 เม็ด)", Category: "วิตามิน", UnitCost: 180, UnitPrice: 520, OnHand: 95, Reorder: 40, DaysSupply: 60, Sold30: 33, LastSale: day(-1)},
			{ID: "p6", SKU: "MGN-60", Name: "Magnesium Glycinate (60 เม็ด)", Category: "แร่ธาตุ", UnitCost: 220, UnitPrice: 590, OnHand: 58, Reorder: 30, DaysSupply: 30, Sold30: 17, LastSale: day(-6)},
			{ID: "p7", SKU: "COL-14", Name: "Collagen Peptide (14 ซอง)", Category: "ผิวพรรณ", UnitCost: 480, UnitPrice: 1190, OnHand: 72, Reorder: 25, DaysSupply: 14, Sold30: 4, LastSale: day(-71)},
			{ID: "p8", SKU: "OMG-30", Name: "Omega-3 Algae (30 แคปซูล)", Category: "วิตามิน", UnitCost: 390, UnitPrice: 890, OnHand: 44, Reorder: 20, DaysSupply: 30, Sold30: 0, LastSale: day(-94)},
			{ID: "p9", SKU: "ZNC-30", Name: "Zinc Picolinate (30 เม็ด)", Category: "แร่ธาตุ", UnitCost: 120, UnitPrice: 390, OnHand: 150, Reorder: 30, DaysSupply: 30, Sold30: 2, LastSale: day(-63)},
		},
		customers: []Customer{
			{ID: "c1", Name: "คุณนลิน วัฒนกุล", Channel: "LINE", Contact: "@nalin.w", ProductID: "p1", Qty: 1, LastOrder: day(-27), Orders: 3, TotalSpent: 3870},
			{ID: "c2", Name: "คุณพิมพ์ชนก ตั้งใจ", Channel: "LINE", Contact: "@pimchanok", ProductID: "p2", Qty: 2, LastOrder: day(-55), Orders: 2, TotalSpent: 3160},
			{ID: "c3", Name: "คุณอรทัย บุญมา", Channel: "โทร", Contact: "089-555-0123", ProductID: "p3", Qty: 1, LastOrder: day(-24), Orders: 5, TotalSpent: 4950},
			{ID: "c4", Name: "คุณกมลา ชูเกียรติ", Channel: "หน้าร้าน", Contact: "-", ProductID: "p5", Qty: 1, LastOrder: day(-40), Orders: 1, TotalSpent: 520},
			{ID: "c5", Name: "คุณวราภรณ์ สุขใจ", Channel: "LINE", Contact: "@waraporn.s", ProductID: "p1", Qty: 2, LastOrder: day(-58), Orders: 4, TotalSpent: 7740},
			{ID: "c6", Name: "คุณสุชาดา แก้วใส", Channel: "LINE", Contact: "@suchada.k", ProductID: "p2", Qty: 1, LastOrder: day(-26), Orders: 1, TotalSpent: 790},
			{ID: "c7", Name: "คุณเบญจวรรณ พรหมดี", Channel: "โทร", Contact: "081-555-0456", ProductID: "p3", Qty: 2, LastOrder: day(-95), Orders: 2, TotalSpent: 3960},
			{ID: "c11", Name: "คุณรุ่งนภา อินทร์แก้ว", Channel: "LINE", Contact: "@rungnapa.i", ProductID: "p2", Qty: 1, LastOrder: day(-82), Orders: 3, TotalSpent: 2370},
			{ID: "c8", Name: "คุณชลธิชา เรืองรอง", Channel: "LINE", Contact: "@chonthicha", ProductID: "p6", Qty: 1, LastOrder: day(-12), Orders: 2, TotalSpent: 1180},
			{ID: "c9", Name: "คุณมณีรัตน์ ทองดี", Channel: "หน้าร้าน", Contact: "-", ProductID: "p4", Qty: 1, LastOrder: day(-29), Orders: 1, TotalSpent: 450},
			{ID: "c10", Name: "คุณปวีณา จันทร์เพ็ญ", Channel: "LINE", Contact: "@paweena.j", ProductID: "p1", Qty: 1, LastOrder: day(-8), Orders: 6, TotalSpent: 7740},
		},
	}
}

func daysSince(iso string) int {
	t, err := time.Parse("2006-01-02", iso)
	if err != nil {
		return 0
	}
	return int(time.Since(t).Hours() / 24)
}

const deadAfterDays = 60

func (s *ShopStore) stockRows() []StockRow {
	rows := make([]StockRow, 0, len(s.products))
	for _, p := range s.products {
		r := StockRow{Product: p}
		r.StockValue = float64(p.OnHand) * p.UnitCost
		if p.UnitPrice > 0 {
			r.MarginPct = (p.UnitPrice - p.UnitCost) / p.UnitPrice * 100
		}
		r.Revenue30 = float64(p.Sold30) * p.UnitPrice
		r.Profit30 = float64(p.Sold30) * (p.UnitPrice - p.UnitCost)
		r.DaysSinceSale = daysSince(p.LastSale)
		if p.Sold30 > 0 {
			r.CoverDays = int(float64(p.OnHand) / (float64(p.Sold30) / 30.0))
		} else {
			r.CoverDays = -1
		}
		switch {
		case r.DaysSinceSale >= deadAfterDays && p.OnHand > 0:
			r.Status = "dead"
		case p.OnHand <= p.Reorder:
			r.Status = "low"
		default:
			r.Status = "ok"
		}
		rows = append(rows, r)
	}
	return rows
}

func (s *ShopStore) StockList(status, q string) []StockRow {
	s.mu.RLock()
	defer s.mu.RUnlock()
	q = strings.ToLower(strings.TrimSpace(q))
	out := []StockRow{}
	for _, r := range s.stockRows() {
		if status != "" && status != "all" && r.Status != status {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(r.SKU+" "+r.Name+" "+r.Category), q) {
			continue
		}
		out = append(out, r)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Revenue30 > out[j].Revenue30 })
	return out
}

func (s *ShopStore) StockSummary() StockSummary {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var sum StockSummary
	for _, r := range s.stockRows() {
		sum.SKUCount++
		sum.StockValue += r.StockValue
		sum.Revenue30 += r.Revenue30
		sum.COGS30 += float64(r.Sold30) * r.UnitCost
		switch r.Status {
		case "dead":
			sum.DeadCount++
			sum.DeadValue += r.StockValue
		case "low":
			sum.LowCount++
		}
	}
	sum.GrossProfit30 = sum.Revenue30 - sum.COGS30
	if sum.Revenue30 > 0 {
		sum.MarginPct = sum.GrossProfit30 / sum.Revenue30 * 100
	}
	return sum
}

func (s *ShopStore) product(id string) (Product, bool) {
	for _, p := range s.products {
		if p.ID == id {
			return p, true
		}
	}
	return Product{}, false
}

func (s *ShopStore) customerRows() []CustomerRow {
	rows := make([]CustomerRow, 0, len(s.customers))
	for _, c := range s.customers {
		r := CustomerRow{Customer: c}
		p, ok := s.product(c.ProductID)
		if ok {
			r.ProductName = p.Name
			supply := p.DaysSupply * c.Qty
			t, _ := time.Parse("2006-01-02", c.LastOrder)
			runOut := t.AddDate(0, 0, supply)
			r.RunOutDate = runOut.Format("2006-01-02")
			r.DaysLeft = int(time.Until(runOut).Hours() / 24)
		}
		contacted := c.ContactedAt != "" && daysSince(c.ContactedAt) <= 14
		switch {
		case contacted:
			r.Status = "contacted"
		case r.DaysLeft < -21:
			r.Status = "risk" // หมดไปนานแล้ว ยังไม่กลับมาซื้อ
		case r.DaysLeft <= 7:
			r.Status = "due" // ใกล้หมด/หมดหมาด ๆ ถึงรอบติดตาม
		default:
			r.Status = "ok"
		}
		rows = append(rows, r)
	}
	return rows
}

func (s *ShopStore) CustomerList(status, q string) []CustomerRow {
	s.mu.RLock()
	defer s.mu.RUnlock()
	q = strings.ToLower(strings.TrimSpace(q))
	out := []CustomerRow{}
	for _, r := range s.customerRows() {
		if status != "" && status != "all" && r.Status != status {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(r.Name+" "+r.Contact+" "+r.ProductName), q) {
			continue
		}
		out = append(out, r)
	}
	// เรียงตามความเร่งด่วน: ใกล้หมดก่อน
	sort.Slice(out, func(i, j int) bool { return out[i].DaysLeft < out[j].DaysLeft })
	return out
}

func (s *ShopStore) CRMSummary() CRMSummary {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var sum CRMSummary
	repeat := 0
	for _, r := range s.customerRows() {
		sum.Customers++
		if r.Orders > 1 {
			repeat++
		}
		switch r.Status {
		case "due":
			sum.DueCount++
		case "risk":
			sum.RiskCount++
		case "contacted":
			sum.Contacted7++
		}
	}
	if sum.Customers > 0 {
		sum.RepeatPct = float64(repeat) / float64(sum.Customers) * 100
	}
	return sum
}

func (s *ShopStore) MarkContacted(id string) (*CustomerRow, bool) {
	s.mu.Lock()
	for i := range s.customers {
		if s.customers[i].ID == id {
			s.customers[i].ContactedAt = day(0)
			s.mu.Unlock()
			for _, r := range s.CustomerList("", "") {
				if r.ID == id {
					return &r, true
				}
			}
			return nil, false
		}
	}
	s.mu.Unlock()
	return nil, false
}

// ---- Routes ----

func registerShopRoutes(mux *http.ServeMux) *ShopStore {
	shop := seedShop()

	mux.HandleFunc("GET /api/stock/summary", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, shop.StockSummary())
	})
	mux.HandleFunc("GET /api/stock", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, shop.StockList(r.URL.Query().Get("status"), r.URL.Query().Get("q")))
	})
	mux.HandleFunc("GET /api/crm/summary", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, shop.CRMSummary())
	})
	mux.HandleFunc("GET /api/crm/customers", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, shop.CustomerList(r.URL.Query().Get("status"), r.URL.Query().Get("q")))
	})
	mux.HandleFunc("POST /api/crm/customers/{id}/contact", func(w http.ResponseWriter, r *http.Request) {
		row, ok := shop.MarkContacted(r.PathValue("id"))
		if !ok {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "customer not found"})
			return
		}
		writeJSON(w, http.StatusOK, row)
	})
	return shop
}
