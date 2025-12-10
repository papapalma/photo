import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, authAPI, ApiResponse } from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, password_confirmation: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!token;


   const login = async (email: string, password: string): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await authAPI.login(email, password);
      
      if (response.success) {
        const { user: userData, token: userToken } = response;
        
        setUser(userData);
        setToken(userToken);
        
        // Store in localStorage
        localStorage.setItem('authToken', userToken);
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        throw new Error('Login failed');
      }
    } catch (error: any) {
      console.error('Login error:', error);
      // Preserve the original error structure for validation errors
      if (error.response?.data?.errors) {
        // This is a validation error - throw the original error to preserve the structure
        throw error;
      } else {
        // This is a network or other error - throw a simplified error
        throw new Error(error.response?.data?.message || 'Login failed');
      }
    } finally {
      setIsLoading(false);
    }
  };


  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const storedToken = localStorage.getItem('authToken');
        const storedUser = localStorage.getItem('user');
        let parsedUser = null;
        try {
          parsedUser = storedUser ? JSON.parse(storedUser) : null;
        } catch (error) {
          console.error('Invalid user data in localStorage:', error);
          handleLogout();
        }

        if (storedToken && parsedUser) {
          setToken(storedToken);
          setUser(parsedUser);
          
          // Verify token is still valid by fetching current user
          try {
            const response = await authAPI.me();
            if (response.success) {
              setUser(response.data);
              localStorage.setItem('user', JSON.stringify(response.data));
            }
          } catch (error) {
            // Token is invalid, clear auth state
            handleLogout();
          }
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        handleLogout();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

 
  const register = async (
    name: string, 
    email: string, 
    password: string, 
    password_confirmation: string
  ): Promise<void> => {
    try {
      setIsLoading(true);
      const response = await authAPI.register(name, email, password, password_confirmation);
      
      if (response.success) {
        const { user: userData, token: userToken } = response;
        
        setUser(userData);
        setToken(userToken);
        
        // Store in localStorage
        localStorage.setItem('authToken', userToken);
        localStorage.setItem('user', JSON.stringify(userData));
      } else {
        throw new Error('Registration failed');
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      // Preserve the original error structure for validation errors
      if (error.response?.data?.errors) {
        // This is a validation error - throw the original error to preserve the structure
        throw error;
      } else {
        // This is a network or other error - throw a simplified error
        throw new Error(error.response?.data?.message || 'Registration failed');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    try {
      if (token) {
        await authAPI.logout();
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      handleLogout();
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
  };

  const refreshUser = async (): Promise<void> => {
    try {
      if (token) {
        const response = await authAPI.me();
        if (response.success) {
          setUser(response.data);
          localStorage.setItem('user', JSON.stringify(response.data));
        }
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
      handleLogout();
    }
  };

  const value: AuthContextType = {
    user,
    token,
    isLoading,
    isAuthenticated,
    login,
    register,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Custom hook for role-based access control
export const useRole = () => {
  const { user } = useAuth();
  
  const hasRole = (role: string): boolean => {
    return user?.role === role;
  };

  const hasAnyRole = (roles: string[]): boolean => {
    return user ? roles.includes(user.role) : false;
  };

  const isAdmin = (): boolean => hasRole('admin');
  const isTreasurer = (): boolean => hasRole('treasurer');
  const isSecretary = (): boolean => hasRole('secretary');
  const isMember = (): boolean => hasRole('member');

  return {
    role: user?.role,
    hasRole,
    hasAnyRole,
    isAdmin,
    isTreasurer,
    isSecretary,
    isMember,
  };
};