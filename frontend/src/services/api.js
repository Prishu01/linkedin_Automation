import axios from "axios";

// Standard local backend port is 8000
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Intercept requests to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept responses to handle 401s
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (window.location.pathname !== "/login" && window.location.pathname !== "/register") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  login: async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    if (response.data.access_token) {
      localStorage.setItem("token", response.data.access_token);
      // Fetch profile after login to cache user info
      const profile = await authService.getProfile();
      localStorage.setItem("user", JSON.stringify(profile));
      return { token: response.data.access_token, user: profile };
    }
    return response.data;
  },
  register: async (fullName, email, password) => {
    const response = await api.post("/auth/register", {
      full_name: fullName,
      email,
      password,
    });
    return response.data;
  },
  getProfile: async () => {
    try {
      const response = await api.get("/auth/profile");
      return response.data;
    } catch {
      return { email: localStorage.getItem("email") || "user@example.com", full_name: "LinkedIn Creator" };
    }
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  },
  updateProfile: async (linkedinToken) => {
    const response = await api.put("/auth/profile", { linkedin_token: linkedinToken });
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    user.linkedin_token = linkedinToken;
    localStorage.setItem("user", JSON.stringify(user));
    return response.data;
  },
  disconnectLinkedIn: async () => {
    // Set linkedin_token to empty string to clear it
    const response = await api.put("/auth/profile", { linkedin_token: "" });
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    user.linkedin_token = null;
    localStorage.setItem("user", JSON.stringify(user));
    return response.data;
  },
  getLinkedInAuthUrl: () => {
    // Returns the backend URL — browser navigates there with JWT in header via redirect
    const token = localStorage.getItem("token");
    return `${API_URL}/auth/linkedin?token=${token}`;
  },
  forgotPassword: async (email) => {
    const response = await api.post("/auth/forgot-password", { email });
    return response.data;
  },
  resetPassword: async (token, newPassword) => {
    const response = await api.post("/auth/reset-password", { token, new_password: newPassword });
    return response.data;
  }
};

export const postService = {
  getPosts: async (status = null) => {
    const params = status ? { status } : {};
    const response = await api.get("/posts", { params });
    return response.data;
  },
  getPostById: async (id) => {
    const response = await api.get(`/posts/${id}`);
    return response.data;
  },
  schedulePost: async (title, content, scheduledTime, imageUrl = null) => {
    const response = await api.post("/posts/schedule", {
      title,
      content,
      scheduled_time: scheduledTime,
      image_url: imageUrl,
    });
    return response.data;
  },
  updatePost: async (id, postData) => {
    const response = await api.put(`/posts/${id}`, postData);
    return response.data;
  },
  deletePost: async (id) => {
    const response = await api.delete(`/posts/${id}`);
    return response.data;
  },
  publishPost: async (id) => {
    const response = await api.post(`/posts/publish/${id}`);
    return response.data;
  },
};

export const aiService = {
  generatePost: async (data) => {
    const response = await api.post("/generate-post", data);
    return response.data;
  },
  analyzeImage: async (imageFile, { tone, industry, audience } = {}) => {
    const formData = new FormData();
    formData.append("image", imageFile);
    if (tone) formData.append("tone", tone);
    if (industry) formData.append("industry", industry);
    if (audience) formData.append("audience", audience);
    const response = await api.post("/generate-post/analyze-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
};

export const analyticsService = {
  getAnalytics: async () => {
    const response = await api.get("/analytics");
    return response.data;
  },
  getDashboard: async () => {
    const response = await api.get("/analytics/dashboard");
    return response.data;
  },
  updateAnalytics: async (postId, metrics) => {
    const response = await api.put(`/analytics/${postId}`, metrics);
    return response.data;
  },
  syncAnalytics: async () => {
    const response = await api.post("/analytics/sync");
    return response.data;
  },
};

export const adminService = {
  listUsers: async () => {
    const response = await api.get("/admin/users");
    return response.data;
  },
  deleteUser: async (userId) => {
    const response = await api.delete(`/admin/users/${userId}`);
    return response.data;
  },
  getLogs: async (limit = 100) => {
    const response = await api.get(`/admin/logs?limit=${limit}`);
    return response.data;
  },
  retryPost: async (postId) => {
    const response = await api.post(`/admin/retry/${postId}`);
    return response.data;
  },
};

export default api;
