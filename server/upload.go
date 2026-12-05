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

const (
	maxUploadBytes = 5 << 20 // 5 MB
	uploadDir      = "uploads"
)

// สกุลไฟล์ที่รับ: ตรวจจาก magic bytes จริง ไม่ใช่นามสกุลไฟล์
var allowedImageTypes = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// registerUploadRoutes wires product-image upload + static serving.
func registerUploadRoutes(mux *http.ServeMux, shop *ShopStore) {
	_ = os.MkdirAll(uploadDir, 0o755)

	// เสิร์ฟรูปที่อัพโหลดแล้ว
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/",
		http.FileServer(http.Dir(uploadDir))))

	mux.HandleFunc("POST /api/products/{id}/image", func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")

		shop.mu.RLock()
		_, exists := shop.product(id)
		shop.mu.RUnlock()
		if !exists {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "product not found"})
			return
		}

		r.Body = http.MaxBytesReader(w, r.Body, maxUploadBytes)
		if err := r.ParseMultipartForm(maxUploadBytes); err != nil {
			writeJSON(w, http.StatusRequestEntityTooLarge,
				map[string]string{"error": "ไฟล์ใหญ่เกิน 5 MB"})
			return
		}
		file, _, err := r.FormFile("image")
		if err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "ไม่พบไฟล์ (field: image)"})
			return
		}
		defer file.Close()

		// ตรวจชนิดไฟล์จากเนื้อไฟล์จริง
		head := make([]byte, 512)
		n, _ := io.ReadFull(file, head)
		contentType := http.DetectContentType(head[:n])
		ext, ok := allowedImageTypes[contentType]
		if !ok {
			writeJSON(w, http.StatusUnsupportedMediaType,
				map[string]string{"error": "รับเฉพาะ JPG, PNG, WebP (ไฟล์นี้เป็น " + contentType + ")"})
			return
		}
		if _, err := file.Seek(0, io.SeekStart); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "read error"})
			return
		}

		// ตั้งชื่อใหม่เสมอ กัน path traversal และกัน cache ค้าง
		name := fmt.Sprintf("%s-%d%s", id, time.Now().UnixMilli(), ext)
		dst, err := os.Create(filepath.Join(uploadDir, name))
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "save error"})
			return
		}
		defer dst.Close()
		if _, err := io.Copy(dst, file); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "save error"})
			return
		}

		url := "/uploads/" + name
		shop.mu.Lock()
		for i := range shop.products {
			if shop.products[i].ID == id {
				// ลบรูปเก่าทิ้ง ไม่ให้ไฟล์กองสะสม
				if old := shop.products[i].ImageURL; old != "" {
					oldName := strings.TrimPrefix(old, "/uploads/")
					if oldName != "" && !strings.Contains(oldName, "/") {
						_ = os.Remove(filepath.Join(uploadDir, oldName))
					}
				}
				shop.products[i].ImageURL = url
				break
			}
		}
		shop.mu.Unlock()

		writeJSON(w, http.StatusOK, map[string]string{"imageUrl": url})
	})
}
