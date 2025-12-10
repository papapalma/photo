import { toast as sonnerToast } from 'sonner';

export interface ToastOptions {
  description?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export const toast = {
  success: (message: string, options?: ToastOptions) => {
    return sonnerToast.success(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      action: options?.action,
    });
  },

  error: (message: string, options?: ToastOptions) => {
    return sonnerToast.error(message, {
      description: options?.description,
      duration: options?.duration || 5000,
      action: options?.action,
    });
  },

  warning: (message: string, options?: ToastOptions) => {
    return sonnerToast.warning(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      action: options?.action,
    });
  },

  info: (message: string, options?: ToastOptions) => {
    return sonnerToast.info(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      action: options?.action,
    });
  },

  loading: (message: string, options?: Omit<ToastOptions, 'duration'>) => {
    return sonnerToast.loading(message, {
      description: options?.description,
      action: options?.action,
    });
  },

  promise: <T>(
    promise: Promise<T>,
    {
      loading,
      success,
      error,
    }: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    }
  ) => {
    return sonnerToast.promise(promise, {
      loading,
      success,
      error,
    });
  },

  dismiss: (toastId?: string | number) => {
    return sonnerToast.dismiss(toastId);
  },

  // Convenience methods for common registration scenarios
  registration: {
    success: (name: string) => {
      return toast.success('Account created successfully!', {
        description: `Welcome to ITS Photobooth, ${name}! You can now access all features.`,
        duration: 5000,
      });
    },

    error: (message: string) => {
      return toast.error('Registration failed', {
        description: message,
        duration: 6000,
      });
    },

    validationError: (errors: Record<string, string[]>) => {
      const firstError = Object.values(errors)[0]?.[0];
      return toast.error('Please check your form', {
        description: firstError || 'There are validation errors in your form.',
        duration: 5000,
      });
    },

    loading: () => {
      return toast.loading('Creating your account...', {
        description: 'Please wait while we set up your account.',
      });
    },
  },

  // Convenience methods for common login scenarios
  login: {
    success: (name: string) => {
      return toast.success('Welcome back!', {
        description: `Hello ${name}, you have successfully signed in.`,
        duration: 3000,
      });
    },

    error: (message: string) => {
      return toast.error('Sign in failed', {
        description: message,
        duration: 4000,
      });
    },
  },
};

export default toast;