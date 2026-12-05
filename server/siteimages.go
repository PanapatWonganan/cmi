package main

import (
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"
)

// ช่องรูปของหน้าบ้าน: ตำแหน่งตายตัว หน้าบ้านดึงตาม slot
type SiteSlot struct {
	Slot   string `json:"slot"`
	Label  string `json:"label"`
	Detail string `json:"detail"`
	Size   string `json:"size"` // ขนาดแนะนำ (แสดงใน UI)
	MaxDim int    `json:"-"`    // ด้านยาวสุดหลังย่อ
}

var siteSlots = []SiteSlot{
	{Slot: "hero", Label: "แบนเนอร์หลัก (เดสก์ท็อป)", Detail: "ภาพใหญ่บนสุดของหน้าแรก", Size: "1920×1080 แนวนอน", MaxDim: 1920},
	{Slot: "promo", Label: "แบนเนอร์โปรโมชัน", Detail: "ป้ายแคมเปญกลางหน้าแรก กดแล้วไปหน้ารวมสินค้า", Size: "1600×640 แนวนอน", MaxDim: 1600},
	{Slot: "about", Label: "รูปเกี่ยวกับแบรนด์", Detail: "หน้าเกี่ยวกับเรา", Size: "1600×1000 แนวนอน", MaxDim: 1600},
}

func slotByID(id string) *SiteSlot {
	for i := range siteSlots {
		if siteSlots[i].Slot == id {
			return &siteSlots[i]
		}
	}
	return nil
}

const siteImagesSchema = `
CREATE TABLE IF NOT EXISTS site_images (
	slot       TEXT PRIMARY KEY,
	image_url  TEXT NOT NULL,
	updated_at TEXT NOT NULL
);`

type SiteImageRow struct {
	SiteSlot
	ImageURL  string `json:"imageUrl,omitempty"`
	UpdatedAt string `json:"updatedAt,omitempty"`
}

func (s *ShopStore) siteImages() ([]SiteImageRow, error) {
	rows, err := s.db.Query(`SELECT slot, image_url, updated_at FROM site_images`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	byn := map[string][2]string{}
	for rows.Next() {
		var slot, url, up string
		if err := rows.Scan(&slot, &url, &up); err != nil {
			return nil, err
		}
		byn[slot] = [2]string{url, up}
	}
	out := make([]SiteImageRow, 0, len(siteSlots))
	for _, sl := range siteSlots {
		r := SiteImageRow{SiteSlot: sl}
		if v, ok := byn[sl.Slot]; ok {
			r.ImageURL, r.UpdatedAt = v[0], v[1]
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// PublicProduct: ข้อมูลสำหรับหน้าบ้าน — ไม่มีทุน/กำไร
type PublicProduct struct {
	ID        string  `json:"id"`
	Name      string  `json:"name"`
	Category  string  `json:"category"`
	UnitPrice float64 `json:"unitPrice"`
	OnHand    int     `json:"onHand"`
	ImageURL  string  `json:"imageUrl,omitempty"`
}

func registerSiteRoutes(mux *http.ServeMux, shop *ShopStore) {
	if _, err := shop.db.Exec(siteImagesSchema); err != nil {
		panic(err)
	}

	// รายการช่องรูป (หลังบ้าน)
	mux.HandleFunc("GET /api/site-images", func(w http.ResponseWriter, r *http.Request) {
		list, err := shop.siteImages()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, list)
	})

	// อัพโหลดรูปลงช่อง (หลังบ้าน)
	mux.HandleFunc("POST /api/site-images/{slot}", func(w http.ResponseWriter, r *http.Request) {
		slot := slotByID(r.PathValue("slot"))
		if slot == nil {
			apiError(w, http.StatusNotFound, "ไม่รู้จักช่องรูปนี้")
			return
		}
		r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes)
		if err := r.ParseMultipartForm(maxUploadBytes); err != nil {
			apiError(w, http.StatusRequestEntityTooLarge, "ไฟล์ใหญ่เกิน 10 MB")
			return
		}
		file, _, err := r.FormFile("image")
		if err != nil {
			apiError(w, http.StatusBadRequest, "ไม่พบไฟล์ (field: image)")
			return
		}
		defer file.Close()

		head := make([]byte, 512)
		n, _ := io.ReadFull(file, head)
		contentType := http.DetectContentType(head[:n])
		if !allowedImageTypes[contentType] {
			apiError(w, http.StatusUnsupportedMediaType,
				"รับเฉพาะ JPG, PNG, WebP (ไฟล์นี้เป็น "+contentType+")")
			return
		}
		if _, err := file.Seek(0, io.SeekStart); err != nil {
			apiError(w, http.StatusInternalServerError, "read error")
			return
		}
		data, ext, _, _, err := processImage(file, slot.MaxDim)
		if err != nil {
			apiError(w, http.StatusUnprocessableEntity, "อ่านไฟล์รูปไม่ได้ ไฟล์อาจเสียหาย")
			return
		}
		name := fmt.Sprintf("site-%s-%d%s", slot.Slot, time.Now().UnixMilli(), ext)
		if err := os.WriteFile(filepath.Join(uploadDir, name), data, 0o644); err != nil {
			apiError(w, http.StatusInternalServerError, "save error")
			return
		}

		var oldURL string
		_ = shop.db.QueryRow(`SELECT image_url FROM site_images WHERE slot = ?`, slot.Slot).Scan(&oldURL)
		url := "/uploads/" + name
		if _, err := shop.db.Exec(`INSERT INTO site_images (slot, image_url, updated_at) VALUES (?,?,?)
			ON CONFLICT(slot) DO UPDATE SET image_url = excluded.image_url, updated_at = excluded.updated_at`,
			slot.Slot, url, day(0)); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if oldURL != "" {
			old := strings.TrimPrefix(oldURL, "/uploads/")
			if old != "" && !strings.Contains(old, "/") {
				_ = os.Remove(filepath.Join(uploadDir, old))
			}
		}
		writeJSON(w, http.StatusOK, map[string]string{"slot": slot.Slot, "imageUrl": url})
	})

	// ---- Public (หน้าบ้านดึง ไม่ต้อง login) ----

	mux.HandleFunc("GET /api/public/site-images", func(w http.ResponseWriter, r *http.Request) {
		list, err := shop.siteImages()
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		out := map[string]string{}
		for _, row := range list {
			if row.ImageURL != "" {
				out[row.Slot] = row.ImageURL
			}
		}
		writeJSON(w, http.StatusOK, out)
	})

	mux.HandleFunc("GET /api/public/products", func(w http.ResponseWriter, r *http.Request) {
		rows, err := publicProducts(shop)
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		writeJSON(w, http.StatusOK, rows)
	})
}

// publicProducts ใช้ข้อมูลสต็อกชุดเดียวกับหลังบ้าน แต่กรอง field อ่อนไหว (ทุน/กำไร) ออก
func publicProducts(shop *ShopStore) ([]PublicProduct, error) {
	all, err := shop.stockRows()
	if err != nil {
		return nil, err
	}
	out := make([]PublicProduct, 0, len(all))
	for _, r := range all {
		out = append(out, PublicProduct{
			ID: r.ID, Name: r.Name, Category: r.Category,
			UnitPrice: r.UnitPrice, OnHand: r.OnHand, ImageURL: r.ImageURL,
		})
	}
	return out, nil
}
