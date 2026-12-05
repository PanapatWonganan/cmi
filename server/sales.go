package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"time"
)

type NewCustomer struct {
	Name    string `json:"name"`
	Channel string `json:"channel"`
	Contact string `json:"contact"`
}

type SaleRequest struct {
	ProductID   string       `json:"productId"`
	Qty         int          `json:"qty"`
	UnitPrice   *float64     `json:"unitPrice,omitempty"` // ไม่ส่ง = ใช้ราคาตั้งของสินค้า
	CustomerID  string       `json:"customerId,omitempty"`
	NewCustomer *NewCustomer `json:"newCustomer,omitempty"`
}

type SaleResponse struct {
	SaleID     int64   `json:"saleId"`
	ProductID  string  `json:"productId"`
	CustomerID string  `json:"customerId,omitempty"`
	Qty        int     `json:"qty"`
	Total      float64 `json:"total"`
	OnHandLeft int     `json:"onHandLeft"`
}

func registerSalesRoutes(mux *http.ServeMux, shop *ShopStore) {
	mux.HandleFunc("POST /api/sales", func(w http.ResponseWriter, r *http.Request) {
		var req SaleRequest
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			apiError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		if req.ProductID == "" || req.Qty <= 0 {
			apiError(w, http.StatusBadRequest, "ต้องระบุสินค้าและจำนวนอย่างน้อย 1")
			return
		}
		if req.Qty > 1000 {
			apiError(w, http.StatusBadRequest, "จำนวนมากผิดปกติ (เกิน 1,000)")
			return
		}
		if req.UnitPrice != nil && *req.UnitPrice < 0 {
			apiError(w, http.StatusBadRequest, "ราคาต้องไม่ติดลบ")
			return
		}

		tx, err := shop.db.Begin()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		defer tx.Rollback()

		var cost, price float64
		var onHand int
		err = tx.QueryRow(`SELECT unit_cost, unit_price, on_hand FROM products WHERE id = ?`,
			req.ProductID).Scan(&cost, &price, &onHand)
		if err != nil {
			apiError(w, http.StatusNotFound, "ไม่พบสินค้า")
			return
		}
		if onHand < req.Qty {
			apiError(w, http.StatusConflict,
				fmt.Sprintf("สต็อกไม่พอ (เหลือ %d ชิ้น)", onHand))
			return
		}
		if req.UnitPrice != nil {
			price = *req.UnitPrice
		}

		customerID := strings.TrimSpace(req.CustomerID)
		if req.NewCustomer != nil {
			name := strings.TrimSpace(req.NewCustomer.Name)
			if name == "" {
				apiError(w, http.StatusBadRequest, "ลูกค้าใหม่ต้องมีชื่อ")
				return
			}
			customerID = fmt.Sprintf("c%d", time.Now().UnixMilli())
			channel := req.NewCustomer.Channel
			if channel == "" {
				channel = "หน้าร้าน"
			}
			if _, err := tx.Exec(`INSERT INTO customers (id, name, channel, contact) VALUES (?,?,?,?)`,
				customerID, name, channel, strings.TrimSpace(req.NewCustomer.Contact)); err != nil {
				apiError(w, http.StatusInternalServerError, err.Error())
				return
			}
		} else if customerID != "" {
			var exists int
			if err := tx.QueryRow(`SELECT COUNT(*) FROM customers WHERE id = ?`, customerID).Scan(&exists); err != nil || exists == 0 {
				apiError(w, http.StatusNotFound, "ไม่พบลูกค้า")
				return
			}
		}

		var cid any
		if customerID != "" {
			cid = customerID
		}
		res, err := tx.Exec(`INSERT INTO sales (product_id, customer_id, qty, unit_price, unit_cost, sold_at)
			VALUES (?,?,?,?,?,?)`,
			req.ProductID, cid, req.Qty, price, cost, day(0))
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		saleID, _ := res.LastInsertId()

		if _, err := tx.Exec(`UPDATE products SET on_hand = on_hand - ? WHERE id = ?`,
			req.Qty, req.ProductID); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		// ซื้อแล้วเริ่มรอบติดตามใหม่: ล้างสถานะ "ติดตามแล้ว" ของรอบก่อน
		if customerID != "" {
			if _, err := tx.Exec(`UPDATE customers SET contacted_at = '' WHERE id = ?`, customerID); err != nil {
				apiError(w, http.StatusInternalServerError, err.Error())
				return
			}
		}

		if err := tx.Commit(); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}

		writeJSON(w, http.StatusOK, SaleResponse{
			SaleID:     saleID,
			ProductID:  req.ProductID,
			CustomerID: customerID,
			Qty:        req.Qty,
			Total:      float64(req.Qty) * price,
			OnHandLeft: onHand - req.Qty,
		})
	})
}
