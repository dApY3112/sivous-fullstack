import axios from "axios";

export const API_BASE_URL = "http://localhost:3000/api"; // sau này trỏ tới Express

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 5000,
});
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
export default apiClient;
