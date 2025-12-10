import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { toast } from "../../services/toast";

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegister: (formData: {
    name: string;
    email: string;
    password: string;
    password_confirmation: string;
  }) => void;
  onSwitchToLogin: () => void;
}

export function RegisterModal({ isOpen, onClose, onRegister, onSwitchToLogin }: RegisterModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: ''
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
    
    // Show loading toast
    const loadingToast = toast.registration.loading();

    try {
      await onRegister(formData);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToast);
      toast.registration.success(formData.name);
      
      // Reset form and close modal
      setFormData({
        name: '',
        email: '',
        password: '',
        password_confirmation: ''
      });
      onClose();
    } catch (error: any) {
      // Dismiss loading toast
      toast.dismiss(loadingToast);
      
      if (error.response?.data?.errors) {
        setErrors(error.response.data.errors);
        // Show a simpler toast that doesn't compete with inline errors
        toast.error('Please fix the errors below', {
          description: 'Check the highlighted fields and try again.',
          duration: 4000,
        });
      } else if (error.response?.data?.message) {
        toast.registration.error(error.response.data.message);
      } else {
        toast.registration.error('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle>Create Account</DialogTitle>
          <DialogDescription>
            Join the ITS Photobooth Management System
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div>
            <Label htmlFor="fullname">Full Name</Label>
            <Input 
              id="fullname" 
              type="text" 
              placeholder="Juan Dela Cruz" 
              className={`rounded-xl mt-2 ${errors.name ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              required
            />
            {errors.name && <p className="text-red-600 text-sm mt-1 font-bold">{errors.name[0]}</p>}
          </div>
          <div>
            <Label htmlFor="register-email">Email Address</Label>
            <Input 
              id="register-email" 
              type="email" 
              placeholder="your.email@its.edu" 
              className={`rounded-xl mt-2 ${errors.email ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.email}
              onChange={(e) => handleInputChange('email', e.target.value)}
              required
            />
            {errors.email && <p className="text-red-600 text-sm mt-1 font-bold">{errors.email[0]}</p>}
          </div>
          <div>
            <Label htmlFor="register-password">Password</Label>
            <Input 
              id="register-password" 
              type="password" 
              placeholder="Create a strong password" 
              className={`rounded-xl mt-2 ${errors.password ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.password}
              onChange={(e) => handleInputChange('password', e.target.value)}
              required
            />
            {errors.password && <p className="text-red-600 text-sm mt-1 font-bold">{errors.password[0]}</p>}
          </div>
          <div>
            <Label htmlFor="confirm-password">Confirm Password</Label>
            <Input 
              id="confirm-password" 
              type="password" 
              placeholder="Confirm your password" 
              className={`rounded-xl mt-2 ${errors.password_confirmation ? 'border-red-600 border-2 focus:border-red-600 focus:ring-red-200' : ''}`}
              value={formData.password_confirmation}
              onChange={(e) => handleInputChange('password_confirmation', e.target.value)}
              required
            />
            {errors.password_confirmation && <p className="text-red-600 text-sm mt-1 font-bold">{errors.password_confirmation[0]}</p>}
          </div>

          <Button 
            type="submit"
            className="w-full rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
            disabled={isLoading}
          >
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-xs text-gray-500 text-center mt-4">
          Already have an account?{" "}
          <button 
            onClick={() => {
              onClose();
              onSwitchToLogin();
            }}
            className="text-[#2E7D32] hover:underline"
          >
            Sign in here
          </button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
