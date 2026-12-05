package main

import (
	"context"
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"log"
	"net/http"
	"strings"
	"time"

	"golang.org/x/crypto/bcrypt"
)

const (
	sessionCookie = "session"
	sessionDays   = 30
)

type AuthUser struct {
	ID       string `json:"id"`
	Username string `json:"username"`
	Name     string `json:"name"`
	Role     string `json:"role"` // owner | staff
}

type ctxKey int

const userCtxKey ctxKey = 0

func currentUser(r *http.Request) *AuthUser {
	u, _ := r.Context().Value(userCtxKey).(*AuthUser)
	return u
}

const authSchema = `
CREATE TABLE IF NOT EXISTS users (
	id            TEXT PRIMARY KEY,
	username      TEXT NOT NULL UNIQUE,
	display_name  TEXT NOT NULL,
	role          TEXT NOT NULL DEFAULT 'staff',
	password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
	token      TEXT PRIMARY KEY,
	user_id    TEXT NOT NULL REFERENCES users(id),
	expires_at TEXT NOT NULL
);
`

// seedUsers สร้างผู้ใช้ตั้งต้นเมื่อตาราง users ว่าง
func seedUsers(db *sql.DB) error {
	if _, err := db.Exec(authSchema); err != nil {
		return err
	}
	var n int
	if err := db.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&n); err != nil {
		return err
	}
	if n > 0 {
		return nil
	}
	users := []struct{ id, username, name, role, password string }{
		{"u1", "owner", "เจ้าของร้าน", "owner", "cmmlife123"},
		{"u2", "staff", "พนักงานร้าน", "staff", "staff123"},
	}
	for _, u := range users {
		hash, err := bcrypt.GenerateFromPassword([]byte(u.password), bcrypt.DefaultCost)
		if err != nil {
			return err
		}
		if _, err := db.Exec(`INSERT INTO users (id, username, display_name, role, password_hash)
			VALUES (?,?,?,?,?)`, u.id, u.username, u.name, u.role, string(hash)); err != nil {
			return err
		}
	}
	log.Println("seeded users: owner/cmmlife123, staff/staff123 — เปลี่ยนรหัสผ่านทันทีหลัง login แรก")
	return nil
}

func newToken() string {
	b := make([]byte, 32)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func nowISO() string { return time.Now().UTC().Format(time.RFC3339) }

func (s *ShopStore) userBySession(token string) *AuthUser {
	if token == "" {
		return nil
	}
	var u AuthUser
	err := s.db.QueryRow(`
		SELECT u.id, u.username, u.display_name, u.role
		FROM sessions s JOIN users u ON u.id = s.user_id
		WHERE s.token = ? AND s.expires_at > ?`, token, nowISO()).
		Scan(&u.ID, &u.Username, &u.Name, &u.Role)
	if err != nil {
		return nil
	}
	return &u
}

func setSessionCookie(w http.ResponseWriter, token string, maxAge int) {
	http.SetCookie(w, &http.Cookie{
		Name:     sessionCookie,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
}

// isPublic: เส้นทางที่ไม่ต้อง login — ทุกอย่างนอก /api/* คือไฟล์หน้าเว็บ
// (ตัวหน้าแดชบอร์ดเองเช็ค session ฝั่ง client แล้วเด้งไป /login; ข้อมูลจริง
// ทั้งหมดอยู่หลัง /api/* ซึ่งตรวจ session เสมอ)
func isPublic(r *http.Request) bool {
	p := r.URL.Path
	if !strings.HasPrefix(p, "/api/") {
		return true
	}
	return p == "/api/health" || p == "/api/auth/login" ||
		(r.Method == http.MethodGet && strings.HasPrefix(p, "/api/public/"))
}

// ownerOnly: การจัดการสินค้า (ยกเว้นรับของเข้า/อัพรูป) สงวนสิทธิ์เจ้าของ
func ownerOnly(r *http.Request) bool {
	p := r.URL.Path
	if !strings.HasPrefix(p, "/api/products") {
		return false
	}
	switch r.Method {
	case http.MethodPost:
		return p == "/api/products" // สร้างสินค้า; /receive และ /image ให้พนักงานทำได้
	case http.MethodPatch, http.MethodDelete:
		return !strings.HasSuffix(p, "/receive") && !strings.HasSuffix(p, "/image")
	}
	return false
}

func authMiddleware(shop *ShopStore, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodOptions || isPublic(r) {
			next.ServeHTTP(w, r)
			return
		}
		var token string
		if c, err := r.Cookie(sessionCookie); err == nil {
			token = c.Value
		}
		user := shop.userBySession(token)
		if user == nil {
			apiError(w, http.StatusUnauthorized, "กรุณาเข้าสู่ระบบ")
			return
		}
		if ownerOnly(r) && user.Role != "owner" {
			apiError(w, http.StatusForbidden, "สิทธิ์เจ้าของเท่านั้น")
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), userCtxKey, user)))
	})
}

func registerAuthRoutes(mux *http.ServeMux, shop *ShopStore) {
	mux.HandleFunc("POST /api/auth/login", func(w http.ResponseWriter, r *http.Request) {
		var in struct {
			Username string `json:"username"`
			Password string `json:"password"`
		}
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			apiError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		var u AuthUser
		var hash string
		err := shop.db.QueryRow(`SELECT id, username, display_name, role, password_hash
			FROM users WHERE username = ?`, strings.TrimSpace(in.Username)).
			Scan(&u.ID, &u.Username, &u.Name, &u.Role, &hash)
		if err != nil || bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.Password)) != nil {
			// หน่วงเล็กน้อยกันเดารหัสรัว ๆ
			time.Sleep(300 * time.Millisecond)
			apiError(w, http.StatusUnauthorized, "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง")
			return
		}
		// ล้าง session หมดอายุไปด้วย
		_, _ = shop.db.Exec(`DELETE FROM sessions WHERE expires_at <= ?`, nowISO())
		token := newToken()
		expires := time.Now().UTC().AddDate(0, 0, sessionDays).Format(time.RFC3339)
		if _, err := shop.db.Exec(`INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)`,
			token, u.ID, expires); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		setSessionCookie(w, token, sessionDays*24*3600)
		writeJSON(w, http.StatusOK, u)
	})

	mux.HandleFunc("POST /api/auth/logout", func(w http.ResponseWriter, r *http.Request) {
		if c, err := r.Cookie(sessionCookie); err == nil {
			_, _ = shop.db.Exec(`DELETE FROM sessions WHERE token = ?`, c.Value)
		}
		setSessionCookie(w, "", -1)
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})

	mux.HandleFunc("GET /api/auth/me", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, http.StatusOK, currentUser(r))
	})

	mux.HandleFunc("POST /api/auth/password", func(w http.ResponseWriter, r *http.Request) {
		u := currentUser(r)
		var in struct {
			OldPassword string `json:"oldPassword"`
			NewPassword string `json:"newPassword"`
		}
		if err := json.NewDecoder(r.Body).Decode(&in); err != nil {
			apiError(w, http.StatusBadRequest, "invalid JSON")
			return
		}
		if len(in.NewPassword) < 8 {
			apiError(w, http.StatusBadRequest, "รหัสผ่านใหม่ต้องยาวอย่างน้อย 8 ตัวอักษร")
			return
		}
		var hash string
		if err := shop.db.QueryRow(`SELECT password_hash FROM users WHERE id = ?`, u.ID).Scan(&hash); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if bcrypt.CompareHashAndPassword([]byte(hash), []byte(in.OldPassword)) != nil {
			apiError(w, http.StatusUnauthorized, "รหัสผ่านเดิมไม่ถูกต้อง")
			return
		}
		newHash, err := bcrypt.GenerateFromPassword([]byte(in.NewPassword), bcrypt.DefaultCost)
		if err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if _, err := shop.db.Exec(`UPDATE users SET password_hash = ? WHERE id = ?`,
			string(newHash), u.ID); err != nil {
			apiError(w, http.StatusInternalServerError, err.Error())
			return
		}
		// บังคับอุปกรณ์อื่น login ใหม่ แต่คง session ปัจจุบันไว้
		if c, err := r.Cookie(sessionCookie); err == nil {
			_, _ = shop.db.Exec(`DELETE FROM sessions WHERE user_id = ? AND token != ?`, u.ID, c.Value)
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	})
}
