import axios, { type AxiosProgressEvent } from 'axios';
import { Event, Template } from '../types';

// API Configuration - Environment-based URL
const API_BASE_URL = (import.meta.env.VITE_API_URL as string) || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false, // Use token-based auth instead of cookies
});

// Request interceptor for authentication
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    // Normalize API responses and surface API-level errors.
    // Backend uses a wrapper shape `{ success: boolean, data: any, message?: string }` in many endpoints.
    const raw = response.data;

    // If the backend follows the { success, data, message } convention, handle it centrally
    if (raw && typeof raw === 'object' && Object.prototype.hasOwnProperty.call(raw, 'success')) {
      if (raw.success === false) {
        const apiError = new Error(raw.message || 'API returned an error');
        // Attach the axios response so callers can inspect status/data
        (apiError as any).response = response;
        return Promise.reject(apiError);
      }

      // success === true -> return the inner payload for easier consumption by callers
      // If the wrapper contains `data`, unwrap to it; otherwise return the raw wrapper.
      return raw.data !== undefined ? raw.data : raw;
    }

    // Fallback: return raw response data when no `success` wrapper is present
    return raw;
  },
  (error) => {
    // If request asked to skip auth redirect (public endpoints), don't redirect
    const skipRedirect = error.config?.headers && (error.config.headers['X-Skip-Auth-Redirect'] || error.config.headers['x-skip-auth-redirect']);
    if (error.response?.status === 401 && !skipRedirect) {
      // Handle unauthorized access
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      // Redirect to login if needed
      window.location.href = '/';
    }
    return Promise.reject(error);
  }
);

// Types based on Laravel backend
export interface User {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'treasurer' | 'secretary' | 'member';
  avatar?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  // optional convenience property used by some UI (number of sessions/photos)
  sessions?: number;
}

export interface PhotoboothSession {
  id: number;
  session_code: string;
  user_id: number;
  event_name?: string;
  total_photos: number;
  session_duration?: number;
  status: 'active' | 'completed' | 'cancelled';
  started_at: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
  user?: User;
  photos?: Photo[];
}

export interface Photo {
  id: number;
  session_id: number;
  file_path: string;
  thumbnail_path?: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  width?: number;
  height?: number;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  url?: string;
  thumbnail_url?: string;
}

export interface Product {
  id: number;
  name: string;
  description?: string;
  sku: string;
  price: number;
  cost?: number;
  quantity_in_stock: number;
  min_stock_level: number;
  category?: string;
  image_path?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  image_url?: string;
}

export interface Transaction {
  id: number;
  transaction_number: string;
  user_id: number;
  customer_name?: string;
  customer_email?: string;
  subtotal: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'other';
  payment_status: 'pending' | 'paid' | 'refunded' | 'cancelled';
  notes?: string;
  transaction_date: string;
  created_at: string;
  updated_at: string;
  user?: User;
  items?: TransactionItem[];
}

export interface TransactionItem {
  id: number;
  transaction_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
  updated_at: string;
  product?: Product;
}

export interface Expense {
  id: number;
  user_id: number;
  category: string;
  description: string;
  amount: number;
  receipt_path?: string;
  vendor?: string;
  expense_date: string;
  is_reimbursable: boolean;
  status: 'pending' | 'approved' | 'rejected';
  approved_by?: number;
  approved_at?: string;
  created_at: string;
  updated_at: string;
  user?: User;
  approver?: User;
  receipt_url?: string;
}

// Member is an alias of User in the backend (members are users with role='member').
// Keep the exported Member name for compatibility across the frontend.
export type Member = User;

// Normalize various backend/frontend user shapes to the canonical `User` shape.
export function normalizeUser(raw: any): User {
  if (!raw) {
    return {
      id: 0,
      name: '',
      email: '',
      role: 'member',
      is_active: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as User;
  }

  const name = raw.name || raw.full_name || (raw.first_name ? `${raw.first_name}${raw.last_name ? ' ' + raw.last_name : ''}` : '') || '';
  const email = raw.email || raw.user_email || '';
  const role = raw.role || raw.user_role || 'member';
  const is_active = typeof raw.is_active === 'boolean' ? raw.is_active : (raw.status ? String(raw.status).toLowerCase() === 'active' : !!raw.active);
  const created_at = raw.created_at || raw.joined || raw.joined_date || raw.createdAt || new Date().toISOString();
  const updated_at = raw.updated_at || raw.updatedAt || created_at;

  const sessions = typeof raw.sessions === 'number' ? raw.sessions : (Array.isArray(raw.photos) ? raw.photos.length : (raw.session_count || raw.sessions_count || undefined));

  return {
    id: raw.id,
    name,
    email,
    role,
    avatar: raw.avatar || raw.avatar_url || raw.photo || undefined,
    is_active,
    created_at,
    updated_at,
    sessions,
  } as User;
}

export interface FileRecord {
  id: number;
  user_id: number;
  name: string;
  original_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  category?: string;
  description?: string;
  is_public: boolean;
  download_count: number;
  created_at: string;
  updated_at: string;
  user?: User;
  download_url?: string;
  formatted_size?: string;
}

export interface UserLog {
  id: number;
  user_id?: number;
  action: string;
  description: string;
  ip_address?: string;
  user_agent?: string;
  properties?: any;
  created_at: string;
  user?: User;
  role?: string;
}

// API Response Types
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Login/Register response has user and token at root level
export interface AuthResponse {
  success: boolean;
  user: User;
  token: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: {
    data: T[];
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
  };
}

// Authentication API
export const authAPI = {
  async login(email: string, password: string): Promise<AuthResponse> {
    return api.post('/login', { email, password });
  },

  async register(name: string, email: string, password: string, password_confirmation: string): Promise<AuthResponse> {
    return api.post('/register', { name, email, password, password_confirmation });
  },

  async logout(): Promise<ApiResponse<null>> {
    return api.post('/logout');
  },

  async me(): Promise<ApiResponse<User>> {
    return api.get('/user');
  },
};

// Photobooth API
export const photoboothAPI = {
  async getSessions(page = 1, per_page = 10): Promise<PaginatedResponse<PhotoboothSession>> {
    return api.get(`/photobooth/sessions?page=${page}&per_page=${per_page}`);
  },

  async createSession(event_name?: string): Promise<ApiResponse<PhotoboothSession>> {
    return api.post('/photobooth/sessions', { event_name });
  },

  async getSession(sessionId: number): Promise<ApiResponse<PhotoboothSession>> {
    return api.get(`/photobooth/sessions/${sessionId}`);
  },

  async completeSession(sessionId: number): Promise<ApiResponse<PhotoboothSession>> {
    return api.post(`/photobooth/sessions/${sessionId}/complete`);
  },

  async uploadPhoto(sessionId: number, photo: File): Promise<ApiResponse<Photo>> {
    const formData = new FormData();
    formData.append('photo', photo);
    return api.post(`/photobooth/sessions/${sessionId}/photos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  async getPhotos(sessionId: number): Promise<ApiResponse<Photo[]>> {
    return api.get(`/photobooth/sessions/${sessionId}/photos`);
  },

  async deletePhoto(photoId: number): Promise<ApiResponse<null>> {
    return api.delete(`/photobooth/photos/${photoId}`);
  },

  async toggleFavorite(photoId: number): Promise<ApiResponse<Photo>> {
    return api.post(`/photobooth/photos/${photoId}/favorite`);
  },
  
  // Save photo using base64/data-url payload (general photos endpoint)
  async savePhoto(payload: {
    imageData: string;
    layout?: string;
    frame?: string;
    filter?: string;
    eventId?: number | string;
    metadata?: any;
  }): Promise<ApiResponse<Photo>> {
    return api.post('/photos', payload);
  },

  // Add photo to backend print queue
  async addToPrintQueue(photoId: number): Promise<ApiResponse<null>> {
    return api.post(`/photos/${photoId}/print`);
  },
};

// Products API
export const productsAPI = {
  async getProducts(page = 1, per_page = 10, search?: string, category?: string): Promise<PaginatedResponse<Product>> {
    const params = new URLSearchParams({ page: page.toString(), per_page: per_page.toString() });
    if (search) params.append('search', search);
    if (category) params.append('category', category);
    return api.get(`/products?${params}`);
  },

  async getProduct(productId: number): Promise<ApiResponse<Product>> {
    return api.get(`/products/${productId}`);
  },

  async createProduct(product: Partial<Product>): Promise<ApiResponse<Product>> {
    return api.post('/products', product);
  },

  async updateProduct(productId: number, product: Partial<Product>): Promise<ApiResponse<Product>> {
    return api.put(`/products/${productId}`, product);
  },

  async deleteProduct(productId: number): Promise<ApiResponse<null>> {
    return api.delete(`/products/${productId}`);
  },
};

// Transactions API
export const transactionsAPI = {
  async getTransactions(page = 1, per_page = 10): Promise<PaginatedResponse<Transaction>> {
    return api.get(`/transactions?page=${page}&per_page=${per_page}`);
  },

  async getTransaction(transactionId: number): Promise<ApiResponse<Transaction>> {
    return api.get(`/transactions/${transactionId}`);
  },

  async createTransaction(transaction: {
    customer_name: string;
    payment_method: string;
    items: Array<{
      product_id: number;
      quantity: number;
      unit_price: number;
    }>;
    tax_amount?: number;
    discount_amount?: number;
    transaction_date?: string;
    total_amount?: number;
    status?: string;
  }): Promise<ApiResponse<Transaction>> {
    return api.post('/transactions', transaction);
  },
};

// Expenses API
export const expensesAPI = {
  async getExpenses(page = 1, per_page = 10, category?: string, status?: string, search?: string, start_date?: string, end_date?: string): Promise<PaginatedResponse<Expense>> {
    const params = new URLSearchParams({ page: page.toString(), per_page: per_page.toString() });
    if (category) params.append('category', category);
    if (status) params.append('status', status);
    if (search) params.append('search', search);
    if (start_date) params.append('start_date', start_date);
    if (end_date) params.append('end_date', end_date);
    return api.get(`/expenses?${params}`);
  },

  async getCategories(): Promise<ApiResponse<string[]>> {
    return api.get('/expenses/categories');
  },

  async createExpense(expense: FormData): Promise<ApiResponse<Expense>> {
    // Ensure Authorization header is included for FormData posts
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    const headers: Record<string, string> = { 'Content-Type': 'multipart/form-data' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return api.post('/expenses', expense, { headers });
  },

  async approveExpense(expenseId: number): Promise<ApiResponse<Expense>> {
    return api.post(`/expenses/${expenseId}/approve`);
  },

  async rejectExpense(expenseId: number): Promise<ApiResponse<Expense>> {
    return api.post(`/expenses/${expenseId}/reject`);
  },
};

// Members (alias to Users) API — backend stores members as users with role='member'
export const membersAPI = {
  async getMembers(page = 1, per_page = 10, search?: string, status?: string): Promise<PaginatedResponse<Member>> {
    const params = new URLSearchParams({ page: page.toString(), per_page: per_page.toString() });
    // enforce role=member so we fetch users that are members
    params.append('role', 'member');
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    return api.get(`/users?${params}`);
  },

  async getMember(memberId: number): Promise<ApiResponse<Member>> {
    return api.get(`/users/${memberId}`);
  },

  async createMember(member: Partial<Member>): Promise<ApiResponse<Member>> {
    // ensure created user has role 'member' unless caller overrides
    const payload = { ...member, role: (member as any).role || 'member' };
    return api.post('/users', payload);
  },

  async updateMember(memberId: number, member: Partial<Member>): Promise<ApiResponse<Member>> {
    return api.put(`/users/${memberId}`, member);
  },

  async deleteMember(memberId: number): Promise<ApiResponse<null>> {
    return api.delete(`/users/${memberId}`);
  },
};

// Files API
export const filesAPI = {
  async getFiles(page = 1, per_page = 10, category?: string): Promise<PaginatedResponse<FileRecord>> {
    const params = new URLSearchParams({ page: page.toString(), per_page: per_page.toString() });
    if (category) params.append('category', category);
    return api.get(`/files?${params}`);
  },

  async uploadFile(file: File, name: string, category?: string, description?: string, is_public = false): Promise<ApiResponse<FileRecord>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    if (category) formData.append('category', category);
    if (description) formData.append('description', description);
    formData.append('is_public', is_public.toString());
    
    return api.post('/files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },

  async downloadFile(fileId: number): Promise<Blob> {
    const response = await api.get(`/files/${fileId}/download`, { responseType: 'blob' });
    return response.data;
  },

  async getPublicFiles(): Promise<ApiResponse<FileRecord[]>> {
    return api.get('/files/public');
  },
};

// Reports API
export const reportsAPI = {
  async getDashboard(): Promise<ApiResponse<any>> {
    return api.get('/reports/dashboard');
  },

  async getFinancialReport(start_date?: string, end_date?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    if (start_date) params.append('start_date', start_date);
    if (end_date) params.append('end_date', end_date);
    return api.get(`/reports/financial?${params}`);
  },

  async getSalesReport(start_date?: string, end_date?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams();
    if (start_date) params.append('start_date', start_date);
    if (end_date) params.append('end_date', end_date);
    return api.get(`/reports/sales?${params}`);
  },

  async getActivityLogs(page = 1, per_page = 10): Promise<PaginatedResponse<UserLog>> {
    return api.get(`/reports/activity-logs?page=${page}&per_page=${per_page}`);
  },
};

// Sales API
export const salesAPI = {
  async getTransactions(page = 1, per_page = 10) {
    // backend exposes transactions at /transactions (api.php)
    return api.get(`/transactions?page=${page}&per_page=${per_page}`);
  },

  async getInventory(page = 1, per_page = 10) {
    // backend exposes inventory at /inventory
    return api.get(`/inventory?page=${page}&per_page=${per_page}`);
  },
};

// Inventory API
export const inventoryAPI = {
  async getProducts(page = 1, per_page = 10): Promise<ApiResponse<any>> {
    return api.get(`/products?page=${page}&per_page=${per_page}`);
  },

  async addItem(item: { 
    name: string;
    price: number;
    stock: number;
  }): Promise<ApiResponse<any>> {
    return api.post('/inventory/add', item);
  },

  async restockItem(restockData: { 
    product_id: number;
    quantity: number; 
    supplier?: string; 
    cost?: number; 
    notes?: string; 
  }): Promise<ApiResponse<any>> {
    return api.post('/inventory/restock', restockData);
  },
};

// Events API
export const eventsAPI = {
  async getEvents(): Promise<ApiResponse<any[]>> {
    return api.get('/events');
  },

  async getPublicEvents(): Promise<ApiResponse<any[]>> {
    // Public endpoint for kiosks/photobooth that doesn't require auth
    return api.get('/events/public');
  },

  async getEvent(eventId: number): Promise<ApiResponse<any>> {
    return api.get(`/events/${eventId}`);
  },

  async createEvent(payload: { name: string; [k: string]: any }): Promise<ApiResponse<any>> {
    return api.post('/events', payload);
  },

  async updateEvent(eventId: number | string, payload: { [k: string]: any }): Promise<ApiResponse<any>> {
    return api.put(`/events/${eventId}`, payload);
  },
};

// Templates API
export const templatesAPI = {
  // Get all templates for an event
  async getTemplates(eventId: number | string): Promise<ApiResponse<Template[]>> {
    return api.get(`/events/${eventId}/templates`);
  },

  // Public templates listing for unauthenticated landing pages
  async getPublicTemplates(eventId: number | string): Promise<ApiResponse<Template[]>> {
    return api.get(`/events/${eventId}/templates/public`, { headers: { 'X-Skip-Auth-Redirect': '1' } });
  },

  // Try to fetch private/templates endpoint but avoid auth redirect so kiosks can attempt access.
  // This lets the frontend try the private templates URL even when unauthenticated; backend may still return 401.
  async getTemplatesAllowPublic(eventId: number | string): Promise<ApiResponse<Template[]>> {
    return api.get(`/events/${eventId}/templates`, { headers: { 'X-Skip-Auth-Redirect': '1' } });
  },

  // Get a single template
  async getTemplate(templateId: number | string): Promise<ApiResponse<Template>> {
    return api.get(`/templates/${templateId}`);
  },

  // Get status endpoint if backend exposes it
  async getTemplateStatus(templateId: number | string): Promise<ApiResponse<any>> {
    return api.get(`/templates/${templateId}/status`);
  },

  // Upload a template with files (background + overlays) using the shared axios instance
  async uploadTemplate(formData: FormData, eventId?: number | string, onUploadProgress?: (pct: number) => void): Promise<ApiResponse<any>> {
    const url = eventId ? `/events/${eventId}/templates` : '/templates';
    return api.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (ev: AxiosProgressEvent) => {
        if (onUploadProgress && ev.total) {
          const pct = Math.round((ev.loaded / ev.total) * 100);
          onUploadProgress(pct);
        }
      }
    });
  },

  // Update an existing template's configuration (placeholders, meta). Does not upload new files.
  async updateTemplate(templateId: number | string, config: any): Promise<ApiResponse<any>> {
    return api.patch(`/templates/${templateId}`, { config_json: config });
  },

  // Delete a template; prefer event-scoped endpoint if eventId is provided
  async deleteTemplate(templateId: number | string, eventId?: number | string): Promise<ApiResponse<any>> {
    const url = eventId ? `/events/${eventId}/templates/${templateId}` : `/templates/${templateId}`;
    return api.delete(url);
  },
};

// Users API (admin)
export const usersAPI = {
  async listUsers(page = 1, per_page = 20, search?: string, role?: string): Promise<ApiResponse<any>> {
    const params = new URLSearchParams({ page: String(page), per_page: String(per_page) });
    if (search) params.set('search', search);
    if (role) params.set('role', role);
    return api.get(`/admin/users?${params.toString()}`);
  },

  // Soft delete an account; backend should mark as deleted without permanent removal
  async softDeleteUser(userId: number | string): Promise<ApiResponse<any>> {
    // Prefer PATCH to indicate partial update; fallback to DELETE if needed by backend
    try {
      return await api.patch(`/admin/users/${userId}`, { deleted: true });
    } catch (e: any) {
      if (e?.response?.status === 405) {
        return api.delete(`/admin/users/${userId}`);
      }
      throw e;
    }
  },

  async restoreUser(userId: number | string): Promise<ApiResponse<any>> {
    return api.patch(`/admin/users/${userId}/restore`, {});
  },

  async getRoles(): Promise<ApiResponse<string[]>> {
    return api.get('/admin/users/roles');
  },
};

export default api;