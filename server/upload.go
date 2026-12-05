package main

import (
	"bytes"
	"fmt"
	"image"
	"image/jpeg"
	"image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"golang.org/x/image/draw"
	_ "golang.org/x/image/webp" // register WebP decoder
)

const (
	maxUploadBytes = 10 << 20 // 10 MB — ระบบย่อ/บีบอัดเองก่อนเก็บ
	uploadDir      = "uploads"
	maxDimension   = 1200 // ด้านยาวสุดหลังย่อ
	jpegQuality    = 85
)

// สกุลไฟล์ที่รับ: ตรวจจาก magic bytes จริง ไม่ใช่นามสกุลไฟล์
var allowedImageTypes = map[string]bool{
	"image/jpeg": true,
	"image/png":  true,
	"image/webp": true,
}

// processImage decodes, downscales to maxDimension on the longest side,
// and re-encodes: PNG with transparency stays PNG, everything else
// becomes JPEG (q85). Returns the encoded bytes and file extension.
func processImage(src io.Reader) ([]byte, string, int, int, error) {
	img, _, err := image.Decode(src)
	if err != nil {
		return nil, "", 0, 0, fmt.Errorf("decode: %w", err)
	}

	b := img.Bounds()
	w, h := b.Dx(), b.Dy()
	if w > maxDimension || h > maxDimension {
		scale := float64(maxDimension) / float64(max(w, h))
		nw, nh := int(float64(w)*scale+0.5), int(float64(h)*scale+0.5)
		dst := image.NewRGBA(image.Rect(0, 0, nw, nh))
		draw.CatmullRom.Scale(dst, dst.Bounds(), img, b, draw.Over, nil)
		img, w, h = dst, nw, nh
	}

	// รูปที่มีพิกเซลโปร่งใสคงเป็น PNG, นอกนั้นเป็น JPEG ให้ไฟล์เล็ก
	opaque := true
	if o, ok := img.(interface{ Opaque() bool }); ok {
		opaque = o.Opaque()
	}

	var buf bytes.Buffer
	if opaque {
		if err := jpeg.Encode(&buf, img, &jpeg.Options{Quality: jpegQuality}); err != nil {
			return nil, "", 0, 0, fmt.Errorf("encode: %w", err)
		}
		return buf.Bytes(), ".jpg", w, h, nil
	}
	if err := png.Encode(&buf, img); err != nil {
		return nil, "", 0, 0, fmt.Errorf("encode: %w", err)
	}
	return buf.Bytes(), ".png", w, h, nil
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
				map[string]string{"error": "ไฟล์ใหญ่เกิน 10 MB"})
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
		if !allowedImageTypes[contentType] {
			writeJSON(w, http.StatusUnsupportedMediaType,
				map[string]string{"error": "รับเฉพาะ JPG, PNG, WebP (ไฟล์นี้เป็น " + contentType + ")"})
			return
		}
		if _, err := file.Seek(0, io.SeekStart); err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": "read error"})
			return
		}

		// ย่อเป็นสูงสุด 1200px + บีบอัดอัตโนมัติ
		data, ext, outW, outH, err := processImage(file)
		if err != nil {
			writeJSON(w, http.StatusUnprocessableEntity,
				map[string]string{"error": "อ่านไฟล์รูปไม่ได้ ไฟล์อาจเสียหาย"})
			return
		}

		// ตั้งชื่อใหม่เสมอ กัน path traversal และกัน cache ค้าง
		name := fmt.Sprintf("%s-%d%s", id, time.Now().UnixMilli(), ext)
		if err := os.WriteFile(filepath.Join(uploadDir, name), data, 0o644); err != nil {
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

		writeJSON(w, http.StatusOK, map[string]any{
			"imageUrl": url,
			"width":    outW,
			"height":   outH,
			"bytes":    len(data),
		})
	})
}
