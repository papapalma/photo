import { useState, useEffect, useCallback } from 'react';
import { 
  photoboothAPI, 
  eventsAPI,
  productsAPI, 
  transactionsAPI, 
  expensesAPI, 
  membersAPI, 
  filesAPI,
  reportsAPI,
  PhotoboothSession, 
  Photo, 
  Product, 
  Transaction, 
  Expense, 
  Member, 
  FileRecord,
  PaginatedResponse,
  normalizeUser,
} from '../services/api';

// Hook for managing photobooth sessions
export const usePhotoboothSessions = () => {
  const [sessions, setSessions] = useState<PhotoboothSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    last_page: 1,
  });

  const fetchSessions = useCallback(async (page: number = 1, per_page: number = 10) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.getSessions(page, per_page);
      if (response.success) {
        setSessions(response.data.data);
        setPagination({
          current_page: response.data.current_page,
          per_page: response.data.per_page,
          total: response.data.total,
          last_page: response.data.last_page,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch sessions');
    } finally {
      setLoading(false);
    }
  }, []);

  const createSession = useCallback(async (event_name?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.createSession(event_name);
      if (response.success) {
        setSessions(prev => [response.data, ...prev]);
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create session');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const completeSession = useCallback(async (sessionId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.completeSession(sessionId);
      if (response.success) {
        setSessions(prev => 
          prev.map(session => 
            session.id === sessionId ? response.data : session
          )
        );
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to complete session');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    sessions,
    loading,
    error,
    pagination,
    fetchSessions,
    createSession,
    completeSession,
  };
};

// Hook for managing photos
export const usePhotos = (sessionId?: number) => {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPhotos = useCallback(async (id: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.getPhotos(id);
      if (response.success) {
        setPhotos(response.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch photos');
    } finally {
      setLoading(false);
    }
  }, []);

  const uploadPhoto = useCallback(async (sessionId: number, photo: File) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.uploadPhoto(sessionId, photo);
      if (response.success) {
        setPhotos(prev => [response.data, ...prev]);
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to upload photo');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deletePhoto = useCallback(async (photoId: number) => {
    setLoading(true);
    setError(null);
    try {
      await photoboothAPI.deletePhoto(photoId);
      setPhotos(prev => prev.filter(photo => photo.id !== photoId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete photo');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleFavorite = useCallback(async (photoId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.toggleFavorite(photoId);
      if (response.success) {
        setPhotos(prev => 
          prev.map(photo => 
            photo.id === photoId ? response.data : photo
          )
        );
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to toggle favorite');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const savePhoto = useCallback(async (photoPayload: {
    imageData: string;
    layout?: string;
    frame?: string;
    filter?: string;
    eventId?: number | string;
    metadata?: any;
  }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.savePhoto(photoPayload);
      if (response.success) {
        setPhotos(prev => [response.data, ...prev]);
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save photo');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const addToPrintQueue = useCallback(async (photoId: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await photoboothAPI.addToPrintQueue(photoId);
      return response.data;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add to print queue');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (sessionId) {
      fetchPhotos(sessionId);
    }
  }, [sessionId, fetchPhotos]);

  return {
    photos,
    loading,
    error,
    fetchPhotos,
    uploadPhoto,
    deletePhoto,
    toggleFavorite,
    savePhoto,
    addToPrintQueue,
  };
};

// Hook for managing products
export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    last_page: 1,
  });

  const fetchProducts = useCallback(async (page: number = 1, per_page: number = 10, search?: string, category?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await productsAPI.getProducts(page, per_page, search, category);
      if (response.success) {
        setProducts(response.data.data);
        setPagination({
          current_page: response.data.current_page,
          per_page: response.data.per_page,
          total: response.data.total,
          last_page: response.data.last_page,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, []);

  const createProduct = useCallback(async (product: Partial<Product>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await productsAPI.createProduct(product);
      if (response.success) {
        setProducts(prev => [response.data, ...prev]);
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateProduct = useCallback(async (productId: number, product: Partial<Product>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await productsAPI.updateProduct(productId, product);
      if (response.success) {
        setProducts(prev => 
          prev.map(p => p.id === productId ? response.data : p)
        );
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteProduct = useCallback(async (productId: number) => {
    setLoading(true);
    setError(null);
    try {
      await productsAPI.deleteProduct(productId);
      setProducts(prev => prev.filter(p => p.id !== productId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete product');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    products,
    loading,
    error,
    pagination,
    fetchProducts,
    createProduct,
    updateProduct,
    deleteProduct,
  };
};

// Hook for managing members
export const useMembers = () => {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total: 0,
    last_page: 1,
  });

  const fetchMembers = useCallback(async (page: number = 1, per_page: number = 10, search?: string, status?: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await membersAPI.getMembers(page, per_page, search, status);
      if (response.success) {
        // Normalize each returned item into canonical User/Member shape
        setMembers((response.data.data || []).map((r: any) => normalizeUser(r)));
        setPagination({
          current_page: response.data.current_page,
          per_page: response.data.per_page,
          total: response.data.total,
          last_page: response.data.last_page,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  }, []);

  const createMember = useCallback(async (member: Partial<Member>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await membersAPI.createMember(member);
      if (response.success) {
        setMembers(prev => [response.data, ...prev]);
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create user');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateMember = useCallback(async (memberId: number, member: Partial<Member>) => {
    setLoading(true);
    setError(null);
    try {
      const response = await membersAPI.updateMember(memberId, member);
      if (response.success) {
        setMembers(prev => 
          prev.map(m => m.id === memberId ? response.data : m)
        );
        return response.data;
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to update user');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteMember = useCallback(async (memberId: number) => {
    setLoading(true);
    setError(null);
    try {
      await membersAPI.deleteMember(memberId);
      setMembers(prev => prev.filter(m => m.id !== memberId));
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to delete user');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    members,
    loading,
    error,
    pagination,
    fetchMembers,
    createMember,
    updateMember,
    deleteMember,
  };
};

// Hook for dashboard data
export const useDashboard = () => {
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await reportsAPI.getDashboard();
      // `api` response interceptor may unwrap the backend wrapper { success, data }.
      // Normalize payload to support both shapes.
      const payload: any = response?.data ?? response;
      if (payload == null) {
        setDashboardData(null);
      } else if (payload?.success === false) {
        throw new Error(payload?.message || 'Dashboard API returned an error');
      } else {
        // If wrapper present, prefer payload.data, otherwise payload itself is the data.
        const data = payload?.data ?? payload;
        setDashboardData(data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    dashboardData,
    loading,
    error,
    refreshDashboard: fetchDashboard,
  };
};

// Hook for managing events/sessions
import { Event } from '../types';

export const useEvents = () => {
  const [events, setEvents] = useState<Event[]>([]);
  const [activeEvent, setActiveEvent] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // If there's no auth token, use the public events endpoint so kiosks/landing pages can load events
      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      const response = token ? await eventsAPI.getEvents() : await eventsAPI.getPublicEvents();
      // Response shape may vary: { success: true, data: [...] } or { success: true, data: { data: [...] } }
      const payload: any = response?.data ?? response;
      if (!payload) {
        setEvents([]);
      } else if (Array.isArray(payload)) {
        setEvents(payload);
      } else if (Array.isArray(payload.data)) {
        // handle paginated shape or direct data field
        setEvents(payload.data);
      } else if (Array.isArray(payload.data?.data)) {
        setEvents(payload.data.data);
      } else {
        setEvents([]);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch events');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchActiveEvent = useCallback(async () => {
    setError(null);
    try {
      // Try to fetch an 'active' event if backend provides it. Use public endpoint when unauthenticated.
      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      const response = token ? await eventsAPI.getEvents() : await eventsAPI.getPublicEvents();
      const payload: any = response?.data ?? response;
      const list = Array.isArray(payload) ? payload : (payload?.data ?? payload?.data?.data ?? []);
      // Prefer first active flag or the first item
      const active = Array.isArray(list) ? list.find((e: any) => e?.is_active || e?.status === 'active') || list[0] : null;
      setActiveEvent(active ?? null);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch active event');
    }
  }, []);

  // Auto-fetch events and determine an active event on mount so
  // pages (like Photobooth) can rely on `events` and `activeEvent`
  // being available without having to call `fetchEvents` manually.
  useEffect(() => {
    // best-effort: ignore errors here, components can still call fetchEvents
    fetchEvents().catch(() => {});
    fetchActiveEvent().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createEvent = useCallback(async (payload: { name: string; [k: string]: any }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await eventsAPI.createEvent(payload);
      const created = response?.data ?? response;
      if (created) {
        // prepend if array-like
        setEvents(prev => (created && created.id) ? [created, ...prev] : prev);
        return created;
      }
      return null;
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create event');
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const updateActiveEvent = useCallback((event: any) => {
    setActiveEvent(event);
  }, []);

  return {
    events,
    activeEvent,
    loading,
    error,
    fetchEvents,
    fetchActiveEvent,
    createEvent,
    setActiveEvent: updateActiveEvent,
  };
};

export const useAppLoading = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const startLoading = useCallback((message: string = 'Loading...') => {
    setIsLoading(true);
    setLoadingMessage(message);
  }, []);

  const stopLoading = useCallback(() => {
    setIsLoading(false);
    setLoadingMessage('');
  }, []);

  return {
    isLoading,
    loadingMessage,
    startLoading,
    stopLoading,
  };
};