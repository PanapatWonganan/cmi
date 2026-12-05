package main

import (
	"encoding/json"
	"log"
	"net/http"
	"os"
)

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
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

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
	registerAuthRoutes(mux, shop)
	registerShopRoutes(mux, shop)
	registerSalesRoutes(mux, shop)
	registerProductRoutes(mux, shop)
	registerOverviewRoutes(mux, shop)
	registerUploadRoutes(mux, shop)
	registerSiteRoutes(mux, shop)
	registerWebRoutes(mux)

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Backoffice API listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, cors(authMiddleware(shop, mux))))
}
