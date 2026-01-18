// src/auth.js

// Khóa lưu trong localStorage
const TOKEN_KEY = "authToken";
const USER_KEY = "authUser";

// ---- Event system cho Navbar, Admin, v.v. ----
const listeners = new Set();

/**
 * Đăng ký lắng nghe thay đổi auth state (login / logout).
 * Trả về hàm unsubscribe.
 */
export function subscribeAuthChange(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

/**
 * Gọi hàm này sau khi login / logout để
 * các component (Navbar, v.v.) update UI.
 */
export function notifyAuthChange() {
  const isLoggedIn = !!getAuthToken();
  
  // Gọi callbacks đã đăng ký
  for (const cb of listeners) {
    try {
      cb(isLoggedIn);
    } catch (err) {
      console.error("Auth listener error:", err);
    }
  }
  
  // Dispatch event cho các component dùng addEventListener
  window.dispatchEvent(new Event("auth-changed"));
}

// ---- API chính (kiểu cũ) ----

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
  notifyAuthChange();
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
  notifyAuthChange();
}

/**
 * Lưu thông tin user admin (nếu bạn muốn),
 * không bắt buộc phải dùng.
 */
export function setAuthUser(user) {
  if (!user) {
    localStorage.removeItem(USER_KEY);
  } else {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.warn("Failed to save auth user:", e);
    }
  }
}

export function getAuthUser() {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  notifyAuthChange();
}

// ---- Các hàm “wrapper” để tương thích với code security mới nếu lỡ dùng ----

// Dùng như accessToken
export function getAccessToken() {
  return getAuthToken();
}

export function getRefreshToken() {
  // hiện chưa dùng refresh token, nên trả null
  return null;
}

/**
 * Cho trường hợp sau này login trả về { accessToken, refreshToken }
 * nhưng nếu bạn chỉ có token thường thì cũng ok.
 */
export function setTokens({ accessToken, token, user } = {}) {
  const t = accessToken || token;
  if (t) {
    setAuthToken(t);
  }
  if (user) {
    setAuthUser(user);
  }
}

export function clearTokens() {
  logout();
}
