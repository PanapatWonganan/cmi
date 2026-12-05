package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
	"sort"
	"strings"
	"sync"
	"time"
)

// ---- Domain ----

type BillStatus string

const (
	StatusDraft    BillStatus = "draft"
	StatusReview   BillStatus = "review"
	StatusApproved BillStatus = "approved"
	StatusPaid     BillStatus = "paid"
)

var validStatus = map[BillStatus]bool{
	StatusDraft: true, StatusReview: true, StatusApproved: true, StatusPaid: true,
}

type Bill struct {
	ID       string     `json:"id"`
	Number   string     `json:"number"`
	Vendor   string     `json:"vendor"`
	Category string     `json:"category"`
	Amount   float64    `json:"amount"`
	Date     string     `json:"date"` // YYYY-MM-DD
	Owner    string     `json:"owner"`
	Status   BillStatus `json:"status"`
}

type CategorySlice struct {
	Name   string  `json:"name"`
	Amount float64 `json:"amount"`
}

type Summary struct {
	TotalThisMonth   float64         `json:"totalThisMonth"`
	TotalTrend       float64         `json:"totalTrend"` // % vs last month
	PendingCount     int             `json:"pendingCount"`
	PendingAmount    float64         `json:"pendingAmount"`
	PaidThisMonth    float64         `json:"paidThisMonth"`
	PaidCount        int             `json:"paidCount"`
	ActiveVendors    int             `json:"activeVendors"`
	Categories       []CategorySlice `json:"categories"`
	GeneratedAt      time.Time       `json:"generatedAt"`
}

// ---- Store ----

type Store struct {
	mu    sync.RWMutex
	bills []Bill
}

func seed() []Bill {
	return []Bill{
		{ID: "b1", Number: "VB-2024", Vendor: "สยามโลจิสติกส์ จำกัด", Category: "ขนส่ง", Amount: 184500, Date: "2026-12-02", Owner: "ปณิดา ศรีสุข", Status: StatusReview},
		{ID: "b2", Number: "VB-2023", Vendor: "คลาวด์ไทย เทคโนโลยี", Category: "ไอที", Amount: 73205, Date: "2026-12-01", Owner: "รัฐภูมิ อ่อนจันทร์", Status: StatusReview},
		{ID: "b3", Number: "VB-2022", Vendor: "เจริญการพิมพ์", Category: "การตลาด", Amount: 28900, Date: "2026-11-28", Owner: "ศศิธร มิ่งขวัญ", Status: StatusDraft},
		{ID: "b4", Number: "VB-2021", Vendor: "แอตลาส ลีกัล", Category: "ที่ปรึกษา", Amount: 126000, Date: "2026-11-27", Owner: "ปณิดา ศรีสุข", Status: StatusPaid},
		{ID: "b5", Number: "VB-2020", Vendor: "บไรท์เดสก์ ซัพพลาย", Category: "สำนักงาน", Amount: 15340, Date: "2026-11-25", Owner: "ธนกร พูลสวัสดิ์", Status: StatusApproved},
		{ID: "b6", Number: "VB-2019", Vendor: "สยามโลจิสติกส์ จำกัด", Category: "ขนส่ง", Amount: 96200, Date: "2026-11-21", Owner: "รัฐภูมิ อ่อนจันทร์", Status: StatusPaid},
		{ID: "b7", Number: "VB-2018", Vendor: "กรีนแพ็ค บรรจุภัณฑ์", Category: "วัตถุดิบ", Amount: 231750, Date: "2026-11-20", Owner: "ศศิธร มิ่งขวัญ", Status: StatusApproved},
		{ID: "b8", Number: "VB-2017", Vendor: "คลาวด์ไทย เทคโนโลยี", Category: "ไอที", Amount: 73205, Date: "2026-11-15", Owner: "ธนกร พูลสวัสดิ์", Status: StatusPaid},
		{ID: "b9", Number: "VB-2016", Vendor: "มิตรภาพเคมีคอล", Category: "วัตถุดิบ", Amount: 412300, Date: "2026-11-12", Owner: "ปณิดา ศรีสุข", Status: StatusPaid},
		{ID: "b10", Number: "VB-2015", Vendor: "เจริญการพิมพ์", Category: "การตลาด", Amount: 45200, Date: "2026-11-08", Owner: "รัฐภูมิ อ่อนจันทร์", Status: StatusPaid},
		{ID: "b11", Number: "VB-2014", Vendor: "กรีนแพ็ค บรรจุภัณฑ์", Category: "วัตถุดิบ", Amount: 188400, Date: "2026-11-05", Owner: "ศศิธร มิ่งขวัญ", Status: StatusPaid},
		{ID: "b12", Number: "VB-2013", Vendor: "บไรท์เดสก์ ซัพพลาย", Category: "สำนักงาน", Amount: 9980, Date: "2026-11-03", Owner: "ธนกร พูลสวัสดิ์", Status: StatusDraft},
	}
}

func (s *Store) List(status, q string) []Bill {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]Bill, 0, len(s.bills))
	q = strings.ToLower(strings.TrimSpace(q))
	for _, b := range s.bills {
		if status != "" && status != "all" && string(b.Status) != status {
			continue
		}
		if q != "" {
			hay := strings.ToLower(b.Number + " " + b.Vendor + " " + b.Category + " " + b.Owner)
			if !strings.Contains(hay, q) {
				continue
			}
		}
		out = append(out, b)
	}
	sort.Slice(out, func(i, j int) bool { return out[i].Date > out[j].Date })
	return out
}

func (s *Store) UpdateStatus(id string, status BillStatus) (*Bill, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.bills {
		if s.bills[i].ID == id {
			s.bills[i].Status = status
			b := s.bills[i]
			return &b, true
		}
	}
	return nil, false
}

func (s *Store) Summary() Summary {
	s.mu.RLock()
	defer s.mu.RUnlock()

	now := time.Now()
	thisMonth := now.Format("2006-01")
	lastMonth := now.AddDate(0, -1, 0).Format("2006-01")

	var sum Summary
	var lastMonthTotal float64
	vendors := map[string]bool{}
	cats := map[string]float64{}

	for _, b := range s.bills {
		month := b.Date[:7]
		if month == thisMonth {
			sum.TotalThisMonth += b.Amount
		}
		if month == lastMonth {
			lastMonthTotal += b.Amount
		}
		if b.Status == StatusReview {
			sum.PendingCount++
			sum.PendingAmount += b.Amount
		}
		if b.Status == StatusPaid && (month == thisMonth || month == lastMonth) {
			sum.PaidThisMonth += b.Amount
			sum.PaidCount++
		}
		vendors[b.Vendor] = true
		cats[b.Category] += b.Amount
	}
	if lastMonthTotal > 0 {
		sum.TotalTrend = (sum.TotalThisMonth - lastMonthTotal) / lastMonthTotal * 100
	}
	sum.ActiveVendors = len(vendors)
	for name, amt := range cats {
		sum.Categories = append(sum.Categories, CategorySlice{Name: name, Amount: amt})
	}
	sort.Slice(sum.Categories, func(i, j int) bool { return sum.Categories[i].Amount > sum.Categories[j].Amount })
	sum.GeneratedAt = now
	return sum
}

// ---- HTTP ----

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func main() {
	db, err := openDB("data.db")
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	if err := seedUsers(db); err != nil {
		log.Fatalf("seed users: %v", err)
	}
	shop := &ShopStore{db: db}

	store := &Store{bills: seed()}
	mux := http.NewServeMux()
	registerAuthRoutes(mux, shop)
	registerShopRoutes(mux, shop)
	registerSalesRoutes(mux, shop)
	registerProductRoutes(mux, shop)
	registerUploadRoutes(mux, shop)

	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	mux.HandleFunc("GET /api/summary", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, store.Summary())
	})

	mux.HandleFunc("GET /api/bills", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, store.List(r.URL.Query().Get("status"), r.URL.Query().Get("q")))
	})

	mux.HandleFunc("PATCH /api/bills/{id}", func(w http.ResponseWriter, r *http.Request) {
		var body struct {
			Status BillStatus `json:"status"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil || !validStatus[body.Status] {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid status"})
			return
		}
		bill, ok := store.UpdateStatus(r.PathValue("id"), body.Status)
		if !ok {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "bill not found"})
			return
		}
		writeJSON(w, http.StatusOK, bill)
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Backoffice API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, cors(authMiddleware(shop, mux))))
}
