package main

import "net/http"

type DailySales struct {
	Date    string  `json:"date"`
	Revenue float64 `json:"revenue"`
	Profit  float64 `json:"profit"`
	Orders  int     `json:"orders"`
}

type RecentSale struct {
	ID           int64   `json:"id"`
	ProductName  string  `json:"productName"`
	CustomerName string  `json:"customerName"`
	Qty          int     `json:"qty"`
	Total        float64 `json:"total"`
	SoldAt       string  `json:"soldAt"`
}

type Overview struct {
	Today       DailySales   `json:"today"`
	Revenue30   float64      `json:"revenue30"`
	Profit30    float64      `json:"profit30"`
	Orders30    int          `json:"orders30"`
	Daily       []DailySales `json:"daily"` // 30 วันล่าสุด เรียงเก่า→ใหม่
	LowCount    int          `json:"lowCount"`
	DeadCount   int          `json:"deadCount"`
	DeadValue   float64      `json:"deadValue"`
	DueCount    int          `json:"dueCount"`
	RiskCount   int          `json:"riskCount"`
	RecentSales []RecentSale `json:"recentSales"`
}

func (s *ShopStore) Overview() (Overview, error) {
	var ov Overview

	// ยอดขายรายวัน 30 วัน (เติมวันว่างเป็นศูนย์)
	rows, err := s.db.Query(`
		SELECT sold_at, SUM(qty * unit_price), SUM(qty * (unit_price - unit_cost)), COUNT(*)
		FROM sales WHERE sold_at >= ? GROUP BY sold_at`, day(-29))
	if err != nil {
		return ov, err
	}
	byDate := map[string]DailySales{}
	for rows.Next() {
		var d DailySales
		if err := rows.Scan(&d.Date, &d.Revenue, &d.Profit, &d.Orders); err != nil {
			rows.Close()
			return ov, err
		}
		byDate[d.Date] = d
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return ov, err
	}

	for i := -29; i <= 0; i++ {
		date := day(i)
		d, ok := byDate[date]
		if !ok {
			d = DailySales{Date: date}
		}
		ov.Daily = append(ov.Daily, d)
		ov.Revenue30 += d.Revenue
		ov.Profit30 += d.Profit
		ov.Orders30 += d.Orders
	}
	ov.Today = ov.Daily[len(ov.Daily)-1]

	// แจ้งเตือนจากสต็อกและ CRM
	stock, err := s.StockSummary()
	if err != nil {
		return ov, err
	}
	ov.LowCount = stock.LowCount
	ov.DeadCount = stock.DeadCount
	ov.DeadValue = stock.DeadValue
	crm, err := s.CRMSummary()
	if err != nil {
		return ov, err
	}
	ov.DueCount = crm.DueCount
	ov.RiskCount = crm.RiskCount

	// รายการขายล่าสุด
	rs, err := s.db.Query(`
		SELECT s.id, p.name, COALESCE(c.name, 'ขายหน้าร้าน'), s.qty, s.qty * s.unit_price, s.sold_at
		FROM sales s
		JOIN products p ON p.id = s.product_id
		LEFT JOIN customers c ON c.id = s.customer_id
		ORDER BY s.id DESC LIMIT 8`)
	if err != nil {
		return ov, err
	}
	defer rs.Close()
	ov.RecentSales = []RecentSale{}
	for rs.Next() {
		var r RecentSale
		if err := rs.Scan(&r.ID, &r.ProductName, &r.CustomerName, &r.Qty, &r.Total, &r.SoldAt); err != nil {
			return ov, err
		}
		ov.RecentSales = append(ov.RecentSales, r)
	}
	return ov, rs.Err()
}

func registerOverviewRoutes(mux *http.ServeMux, shop *ShopStore) {
	mux.HandleFunc("GET /api/overview", func(w http.ResponseWriter, r *http.Request) {
		ov, err := shop.Overview()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, ov)
	})
}
