package main

import (
	"embed"
	"io/fs"
	"net/http"
	"strings"
)

// webroot = static export ของหลังบ้าน (Next.js) — เติมด้วย build.sh
// ตอน dev (go run) โฟลเดอร์มีแค่ .keep: หลังบ้านรันแยกที่พอร์ต 3000 อยู่แล้ว
//
//go:embed all:webroot
var webFS embed.FS

func registerWebRoutes(mux *http.ServeMux) {
	root, err := fs.Sub(webFS, "webroot")
	if err != nil {
		panic(err)
	}
	fileServer := http.FileServer(http.FS(root))

	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		p := strings.TrimPrefix(r.URL.Path, "/")
		if p == "" {
			p = "index.html"
		}
		if _, err := fs.Stat(root, strings.TrimSuffix(p, "/")); err != nil {
			// ไม่พบไฟล์/โฟลเดอร์ → หน้า 404 ของเว็บ (ถ้า build มาแล้ว)
			if data, err404 := fs.ReadFile(root, "404.html"); err404 == nil {
				w.Header().Set("Content-Type", "text/html; charset=utf-8")
				w.WriteHeader(http.StatusNotFound)
				_, _ = w.Write(data)
				return
			}
			http.NotFound(w, r)
			return
		}
		fileServer.ServeHTTP(w, r)
	})
}
