import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { toast } from "../../services/toast";

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (formData: {
    email: string;
    password: string;
  }) => void;
  onSwitchToRegister: () => void;
}

export function LoginModal({ isOpen, onClose, onLogin, onSwitchToRegister }: LoginModalProps) {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: [] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});
    setIsLoading(true);

    const loadingToast = toast.loading('Signing you in...', {
      description: 'Please wait while we verify your credentials.',
    });

    try {
      await onLogin(formData);

      toast.dismiss(loadingToast);
      toast.success('Login successful!', {
        description: 'Welcome back!',
      });

      setFormData({ email: '', password: '' });
      onClose();
    } catch (error) {
      toast.dismiss(loadingToast);
      toast.error('Login failed. Please check your credentials and try again.');
      setErrors(error.response?.data?.errors || {});
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Sign In</DialogTitle>
          <DialogDescription>
            Access your ITS Photobooth account
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <Label htmlFor="email">Email Address</Label>
            <Input 
              id="email" 
              type="email" 
              placeholder="your.email@its.edu" 
              className={`rounded-xl mt-2 ${errors.email ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
              disabled={isLoading}
            />
            {errors.email && <p className="text-red-600 text-sm mt-1 font-bold">{errors.email[0]}</p>}
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input 
              id="password" 
              type="password" 
              placeholder="Enter your password" 
              className={`rounded-xl mt-2 ${errors.password ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
              disabled={isLoading}
            />
            {errors.password && <p className="text-red-600 text-sm mt-1 font-bold">{errors.password[0]}</p>}
          </div>

          <Button 
            type="submit"
            className="w-full rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
            disabled={isLoading}
          >
            {isLoading ? 'Signing In...' : 'Sign In'}
          </Button>
        </form>

        <p className="text-xs text-gray-500 text-center mt-4">
          Don't have an account?{" "}
          <button 
            onClick={() => {
              onClose();
              onSwitchToRegister();
            }}
            className="text-[#2E7D32] hover:underline"
            disabled={isLoading}
          >
            Register here
          </button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
