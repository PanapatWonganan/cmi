package main

import (
	"database/sql"
	"net/http"
	"sort"
	"strings"
	"time"
)

// ---- Stock domain ----

type Product struct {
	ID         string  `json:"id"`
	SKU        string  `json:"sku"`
	Name       string  `json:"name"`
	Category   string  `json:"category"`
	ImageURL   string  `json:"imageUrl,omitempty"`
	UnitCost   float64 `json:"unitCost"`
	UnitPrice  float64 `json:"unitPrice"`
	OnHand     int     `json:"onHand"`
	Reorder    int     `json:"reorder"`
	DaysSupply int     `json:"daysSupply"`
	Sold30     int     `json:"sold30"`
	LastSale   string  `json:"lastSale"`
}

type StockRow struct {
	Product
	StockValue    float64 `json:"stockValue"`
	MarginPct     float64 `json:"marginPct"`
	Revenue30     float64 `json:"revenue30"`
	Profit30      float64 `json:"profit30"`
	DaysSinceSale int     `json:"daysSinceSale"`
	CoverDays     int     `json:"coverDays"`
	Status        string  `json:"status"` // ok | low | dead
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

type CustomerRow struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	Channel     string  `json:"channel"`
	Contact     string  `json:"contact"`
	ProductID   string  `json:"productId"`
	ProductName string  `json:"productName"`
	Qty         int     `json:"qty"`
	LastOrder   string  `json:"lastOrder"`
	Orders      int     `json:"orders"`
	TotalSpent  float64 `json:"totalSpent"`
	ContactedAt string  `json:"contactedAt,omitempty"`
	RunOutDate  string  `json:"runOutDate"`
	DaysLeft    int     `json:"daysLeft"`
	Status      string  `json:"status"` // ok | due | risk | contacted
}

type CRMSummary struct {
	Customers  int     `json:"customers"`
	RepeatPct  float64 `json:"repeatPct"`
	DueCount   int     `json:"dueCount"`
	RiskCount  int     `json:"riskCount"`
	Contacted7 int     `json:"contacted7"`
}

// ---- Store (SQLite-backed) ----

type ShopStore struct {
	db *sql.DB
}

func day(offset int) string { return time.Now().AddDate(0, 0, offset).Format("2006-01-02") }

func daysSince(iso string) int {
	t, err := time.Parse("2006-01-02", iso)
	if err != nil {
		return 0
	}
	return int(time.Since(t).Hours() / 24)
}

const deadAfterDays = 60

func (s *ShopStore) stockRows() ([]StockRow, error) {
	rows, err := s.db.Query(`
		SELECT p.id, p.sku, p.name, p.category, p.image_url,
		       p.unit_cost, p.unit_price, p.on_hand, p.reorder, p.days_supply,
		       p.created_at,
		       COALESCE(s30.qty, 0), COALESCE(s30.revenue, 0), COALESCE(s30.profit, 0),
		       COALESCE(ls.last_sale, '')
		FROM products p
		LEFT JOIN (
			SELECT product_id, SUM(qty) AS qty,
			       SUM(qty * unit_price) AS revenue,
			       SUM(qty * (unit_price - unit_cost)) AS profit
			FROM sales WHERE sold_at >= ? GROUP BY product_id
		) s30 ON s30.product_id = p.id
		LEFT JOIN (
			SELECT product_id, MAX(sold_at) AS last_sale FROM sales GROUP BY product_id
		) ls ON ls.product_id = p.id`, day(-30))
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []StockRow
	for rows.Next() {
		var r StockRow
		var createdAt string
		if err := rows.Scan(&r.ID, &r.SKU, &r.Name, &r.Category, &r.ImageURL,
			&r.UnitCost, &r.UnitPrice, &r.OnHand, &r.Reorder, &r.DaysSupply,
			&createdAt,
			&r.Sold30, &r.Revenue30, &r.Profit30, &r.LastSale); err != nil {
			return nil, err
		}
		r.StockValue = float64(r.OnHand) * r.UnitCost
		if r.UnitPrice > 0 {
			r.MarginPct = (r.UnitPrice - r.UnitCost) / r.UnitPrice * 100
		}
		if r.LastSale != "" {
			r.DaysSinceSale = daysSince(r.LastSale)
		} else {
			r.DaysSinceSale = -1 // ยังไม่เคยขาย
		}
		if r.Sold30 > 0 {
			r.CoverDays = int(float64(r.OnHand) / (float64(r.Sold30) / 30.0))
		} else {
			r.CoverDays = -1
		}
		// สินค้าที่ไม่เคยขาย: นับอายุจากวันที่เพิ่มเข้าระบบแทน
		idleDays := r.DaysSinceSale
		if r.LastSale == "" {
			if createdAt != "" {
				idleDays = daysSince(createdAt)
			} else {
				idleDays = deadAfterDays // ฐานข้อมูลเก่าไม่มีวันที่สร้าง
			}
		}
		switch {
		case r.OnHand > 0 && idleDays >= deadAfterDays:
			r.Status = "dead"
		case r.OnHand <= r.Reorder:
			r.Status = "low"
		default:
			r.Status = "ok"
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *ShopStore) StockList(status, q string) ([]StockRow, error) {
	all, err := s.stockRows()
	if err != nil {
		return nil, err
	}
	q = strings.ToLower(strings.TrimSpace(q))
	out := []StockRow{}
	for _, r := range all {
		if status != "" && status != "all" && r.Status != status {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(r.SKU+" "+r.Name+" "+r.Category), q) {
			continue
		}
		out = append(out, r)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Revenue30 > out[j].Revenue30 })
	return out, nil
}

func (s *ShopStore) StockSummary() (StockSummary, error) {
	all, err := s.stockRows()
	if err != nil {
		return StockSummary{}, err
	}
	var sum StockSummary
	for _, r := range all {
		sum.SKUCount++
		sum.StockValue += r.StockValue
		sum.Revenue30 += r.Revenue30
		sum.COGS30 += r.Revenue30 - r.Profit30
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
	return sum, nil
}

func (s *ShopStore) customerRows() ([]CustomerRow, error) {
	rows, err := s.db.Query(`
		SELECT c.id, c.name, c.channel, c.contact, c.contacted_at,
		       COALESCE(last.product_id, ''), COALESCE(p.name, ''), COALESCE(p.days_supply, 0),
		       COALESCE(last.qty, 0), COALESCE(last.sold_at, ''),
		       COALESCE(agg.orders, 0), COALESCE(agg.spent, 0)
		FROM customers c
		LEFT JOIN (
			SELECT customer_id, COUNT(*) AS orders, SUM(qty * unit_price) AS spent
			FROM sales WHERE customer_id IS NOT NULL GROUP BY customer_id
		) agg ON agg.customer_id = c.id
		LEFT JOIN sales last ON last.id = (
			SELECT id FROM sales WHERE customer_id = c.id ORDER BY sold_at DESC, id DESC LIMIT 1
		)
		LEFT JOIN products p ON p.id = last.product_id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var out []CustomerRow
	for rows.Next() {
		var r CustomerRow
		var supply int
		if err := rows.Scan(&r.ID, &r.Name, &r.Channel, &r.Contact, &r.ContactedAt,
			&r.ProductID, &r.ProductName, &supply,
			&r.Qty, &r.LastOrder, &r.Orders, &r.TotalSpent); err != nil {
			return nil, err
		}
		if r.LastOrder != "" && supply > 0 {
			t, _ := time.Parse("2006-01-02", r.LastOrder)
			runOut := t.AddDate(0, 0, supply*r.Qty)
			r.RunOutDate = runOut.Format("2006-01-02")
			r.DaysLeft = int(time.Until(runOut).Hours() / 24)
		} else {
			r.DaysLeft = 9999 // ยังไม่มีประวัติซื้อ
		}
		contacted := r.ContactedAt != "" && daysSince(r.ContactedAt) <= 14
		switch {
		case contacted:
			r.Status = "contacted"
		case r.LastOrder == "":
			r.Status = "ok"
		case r.DaysLeft < -21:
			r.Status = "risk"
		case r.DaysLeft <= 7:
			r.Status = "due"
		default:
			r.Status = "ok"
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *ShopStore) CustomerList(status, q string) ([]CustomerRow, error) {
	all, err := s.customerRows()
	if err != nil {
		return nil, err
	}
	q = strings.ToLower(strings.TrimSpace(q))
	out := []CustomerRow{}
	for _, r := range all {
		if status != "" && status != "all" && r.Status != status {
			continue
		}
		if q != "" && !strings.Contains(strings.ToLower(r.Name+" "+r.Contact+" "+r.ProductName), q) {
			continue
		}
		out = append(out, r)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].DaysLeft < out[j].DaysLeft })
	return out, nil
}

func (s *ShopStore) CRMSummary() (CRMSummary, error) {
	all, err := s.customerRows()
	if err != nil {
		return CRMSummary{}, err
	}
	var sum CRMSummary
	repeat := 0
	for _, r := range all {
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
	return sum, nil
}

func (s *ShopStore) MarkContacted(id string) (*CustomerRow, error) {
	res, err := s.db.Exec(`UPDATE customers SET contacted_at = ? WHERE id = ?`, day(0), id)
	if err != nil {
		return nil, err
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, nil
	}
	all, err := s.customerRows()
	if err != nil {
		return nil, err
	}
	for _, r := range all {
		if r.ID == id {
			return &r, nil
		}
	}
	return nil, nil
}

// productImage returns the current image URL, and whether the product exists.
func (s *ShopStore) productImage(id string) (string, bool) {
	var url string
	err := s.db.QueryRow(`SELECT image_url FROM products WHERE id = ?`, id).Scan(&url)
	return url, err == nil
}

func (s *ShopStore) setProductImage(id, url string) error {
	_, err := s.db.Exec(`UPDATE products SET image_url = ? WHERE id = ?`, url, id)
	return err
}

// ---- Routes ----

func apiError(w http.ResponseWriter, code int, msg string) {
	writeJSON(w, code, map[string]string{"error": msg})
}

func registerShopRoutes(mux *http.ServeMux, shop *ShopStore) {
	mux.HandleFunc("GET /api/stock/summary", func(w http.ResponseWriter, r *http.Request) {
		sum, err := shop.StockSummary()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, sum)
	})
	mux.HandleFunc("GET /api/stock", func(w http.ResponseWriter, r *http.Request) {
		list, err := shop.StockList(r.URL.Query().Get("status"), r.URL.Query().Get("q"))
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, list)
	})
	mux.HandleFunc("GET /api/crm/summary", func(w http.ResponseWriter, r *http.Request) {
		sum, err := shop.CRMSummary()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, sum)
	})
	mux.HandleFunc("GET /api/crm/customers", func(w http.ResponseWriter, r *http.Request) {
		list, err := shop.CustomerList(r.URL.Query().Get("status"), r.URL.Query().Get("q"))
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, list)
	})
	mux.HandleFunc("POST /api/crm/customers/{id}/contact", func(w http.ResponseWriter, r *http.Request) {
		row, err := shop.MarkContacted(r.PathValue("id"))
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if row == nil {
			apiError(w, http.StatusNotFound, "customer not found")
			return
		}
		writeJSON(w, http.StatusOK, row)
	})
}
