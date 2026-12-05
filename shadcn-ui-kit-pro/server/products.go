package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

type ProductInput struct {
	SKU        *string  `json:"sku,omitempty"`
	Name       *string  `json:"name,omitempty"`
	Category   *string  `json:"category,omitempty"`
	UnitCost   *float64 `json:"unitCost,omitempty"`
	UnitPrice  *float64 `json:"unitPrice,omitempty"`
	Reorder    *int     `json:"reorder,omitempty"`
	DaysSupply *int     `json:"daysSupply,omitempty"`
	OnHand     *int     `json:"onHand,omitempty"` // ใช้ตอนสร้างเท่านั้น
}

func (in *ProductInput) validate(creating bool) string {
	if creating {
		if in.Name == nil || strings.TrimSpace(*in.Name) == "" {
			return "ต้องมีชื่อสินค้า"
		}
		if in.SKU == nil || strings.TrimSpace(*in.SKU) == "" {
			return "ต้องมี SKU"
		}
	}
	if in.Name != nil && strings.TrimSpace(*in.Name) == "" {
		return "ชื่อสินค้าห้ามว่าง"
	}
	if in.SKU != nil && strings.TrimSpace(*in.SKU) == "" {
		return "SKU ห้ามว่าง"
	}
	if in.UnitCost != nil && *in.UnitCost < 0 {
		return "ทุนต้องไม่ติดลบ"
	}
	if in.UnitPrice != nil && *in.UnitPrice < 0 {
		return "ราคาขายต้องไม่ติดลบ"
	}
	if in.Reorder != nil && *in.Reorder < 0 {
		return "จุดสั่งซื้อซ้ำต้องไม่ติดลบ"
	}
	if in.DaysSupply != nil && *in.DaysSupply <= 0 {
		return "จำนวนวันต่อชิ้นต้องอย่างน้อย 1"
	}
	if in.OnHand != nil && *in.OnHand < 0 {
		return "จำนวนเริ่มต้นต้องไม่ติดลบ"
	}
	return ""
}

func registerProductRoutes(mux *http.ServeMux, shop *ShopStore) {
	// เพิ่มสินค้าใหม่
	mux.HandleFunc("POST /api/products", func(w http.ResponseWriter, r *http.Request) {
		var in ProductInput
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			apiError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		if msg := in.validate(true); msg != "" {
			apiError(w, http.StatusBadRequest, msg)
			return
		}
		get := func(p *float64) float64 {
			if p == nil {
				return 0
			}
			return *p
		}
		geti := func(p *int, def int) int {
			if p == nil {
				return def
			}
			return *p
		}
		cat := ""
		if in.Category != nil {
			cat = strings.TrimSpace(*in.Category)
		}
		id := fmt.Sprintf("p%d", time.Now().UnixMilli())
		_, err := shop.db.Exec(`INSERT INTO products
			(id, sku, name, category, unit_cost, unit_price, on_hand, reorder, days_supply, created_at)
			VALUES (?,?,?,?,?,?,?,?,?,?)`,
			id, strings.TrimSpace(*in.SKU), strings.TrimSpace(*in.Name), cat,
			get(in.UnitCost), get(in.UnitPrice),
			geti(in.OnHand, 0), geti(in.Reorder, 0), geti(in.DaysSupply, 30), day(0))
		if err != nil {
			if strings.Contains(err.Error(), "UNIQUE") {
				apiError(w, http.StatusConflict, "SKU นี้มีอยู่แล้ว")
				return
			}
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"id": id})
	})

	// แก้ไขข้อมูลสินค้า (เฉพาะ field ที่ส่งมา)
	mux.HandleFunc("PATCH /api/products/{id}", func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		var in ProductInput
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			apiError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		if msg := in.validate(false); msg != "" {
			apiError(w, http.StatusBadRequest, msg)
			return
		}
		sets := []string{}
		args := []any{}
		add := func(col string, v any) {
			sets = append(sets, col+" = ?")
			args = append(args, v)
		}
		if in.SKU != nil {
			add("sku", strings.TrimSpace(*in.SKU))
		}
		if in.Name != nil {
			add("name", strings.TrimSpace(*in.Name))
		}
		if in.Category != nil {
			add("category", strings.TrimSpace(*in.Category))
		}
		if in.UnitCost != nil {
			add("unit_cost", *in.UnitCost)
		}
		if in.UnitPrice != nil {
			add("unit_price", *in.UnitPrice)
		}
		if in.Reorder != nil {
			add("reorder", *in.Reorder)
		}
		if in.DaysSupply != nil {
			add("days_supply", *in.DaysSupply)
		}
		if len(sets) == 0 {
			apiError(w, http.StatusBadRequest, "ไม่มีข้อมูลให้แก้ไข")
			return
		}
		args = append(args, id)
		res, err := shop.db.Exec(`UPDATE products SET `+strings.Join(sets, ", ")+` WHERE id = ?`, args...)
		if err != nil {
			if strings.Contains(err.Error(), "UNIQUE") {
				apiError(w, http.StatusConflict, "SKU นี้มีอยู่แล้ว")
				return
			}
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if n, _ := res.RowsAffected(); n == 0 {
			apiError(w, http.StatusNotFound, "ไม่พบสินค้า")
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"id": id})
	})

	// รับของเข้าสต็อก (ปรับทุนเป็นล็อตใหม่ได้)
	mux.HandleFunc("POST /api/products/{id}/receive", func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		var in struct {
			Qty      int      `json:"qty"`
			UnitCost *float64 `json:"unitCost,omitempty"`
		}
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil || in.Qty <= 0 {
			apiError(w, http.StatusBadRequest, "จำนวนรับเข้าต้องอย่างน้อย 1")
			return
		}
		if in.UnitCost != nil && *in.UnitCost < 0 {
			apiError(w, http.StatusBadRequest, "ทุนต้องไม่ติดลบ")
			return
		}
		var res interface{ RowsAffected() (int64, error) }
		var err error
		if in.UnitCost != nil {
			res, err = shop.db.Exec(`UPDATE products SET on_hand = on_hand + ?, unit_cost = ? WHERE id = ?`,
				in.Qty, *in.UnitCost, id)
		} else {
			res, err = shop.db.Exec(`UPDATE products SET on_hand = on_hand + ? WHERE id = ?`, in.Qty, id)
		}
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if n, _ := res.RowsAffected(); n == 0 {
			apiError(w, http.StatusNotFound, "ไม่พบสินค้า")
			return
		}
		var onHand int
		_ = shop.db.QueryRow(`SELECT on_hand FROM products WHERE id = ?`, id).Scan(&onHand)
		writeJSON(w, http.StatusOK, map[string]any{"id": id, "onHand": onHand})
	})

	// ลบสินค้า — เฉพาะตัวที่ไม่มีประวัติขาย
	mux.HandleFunc("DELETE /api/products/{id}", func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		var sales int
		if err := shop.db.QueryRow(`SELECT COUNT(*) FROM sales WHERE product_id = ?`, id).Scan(&sales); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if sales > 0 {
			apiError(w, http.StatusConflict,
				fmt.Sprintf("ลบไม่ได้: มีประวัติขาย %d รายการ (ข้อมูลบัญชีต้องคงไว้)", sales))
			return
		}
		imageURL, _ := shop.productImage(id)
		res, err := shop.db.Exec(`DELETE FROM products WHERE id = ?`, id)
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if n, _ := res.RowsAffected(); n == 0 {
			apiError(w, http.StatusNotFound, "ไม่พบสินค้า")
			return
		}
		if imageURL != "" {
			name := strings.TrimPrefix(imageURL, "/uploads/")
			if name != "" && !strings.Contains(name, "/") {
				_ = os.Remove(filepath.Join(uploadDir, name))
			}
		}
		writeJSON(w, http.StatusOK, map[string]string{"id": id})
	})
}
