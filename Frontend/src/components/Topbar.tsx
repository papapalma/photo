import { Settings, Bell, LogOut } from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/avatar";
import { Badge } from "./ui/badge";
import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./ui/alert-dialog";

interface TopbarProps {
  title: string;
  userRole?: 'admin' | 'treasurer' | 'secretary' | 'member';
  userName?: string;
  onLogout?: () => void;
}

export function Topbar({ title, userRole = 'admin', userName = 'Admin User', onLogout }: TopbarProps) {
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);

  const getRoleBadgeColor = () => {
    switch (userRole) {
      case 'admin': return 'bg-[#2E7D32] text-white';
      case 'treasurer': return 'bg-[#FFB300] text-gray-900';
      case 'secretary': return 'bg-[#FF7043] text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getRoleLabel = () => {
    return userRole.charAt(0).toUpperCase() + userRole.slice(1);
  };

  const handleLogout = () => {
    setShowLogoutDialog(false);
    onLogout?.();
  };

  return (
    <>
      <header className="h-16 md:h-20 bg-white border-b border-gray-200 px-4 md:px-8 flex items-center justify-between">
        <div>
          <h2 className="text-base md:text-2xl">{title}</h2>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <button className="p-2 hover:bg-gray-100 rounded-xl transition-colors relative">
            <Bell className="w-4 h-4 md:w-5 md:h-5 text-gray-600" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-[#FF7043] rounded-full"></span>
          </button>

          <button className="hidden md:block p-2 hover:bg-gray-100 rounded-xl transition-colors">
            <Settings className="w-5 h-5 text-gray-600" />
          </button>

          <div className="hidden md:block w-px h-8 bg-gray-200"></div>

          <button 
            onClick={() => setShowLogoutDialog(true)}
            className="flex items-center gap-2 md:gap-3 hover:bg-gray-100 rounded-xl px-2 md:px-3 py-1 md:py-2 transition-colors"
          >
            <Avatar className="w-8 h-8 md:w-10 md:h-10">
              <AvatarFallback className="bg-[#2E7D32] text-white text-xs">
                {userName.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div className="text-left hidden sm:block">
              <p className="text-sm">{userName}</p>
              <Badge className={`text-xs px-2 py-0 ${getRoleBadgeColor()}`}>
                {getRoleLabel()}
              </Badge>
            </div>
            <LogOut className="w-4 h-4 text-gray-500" />
          </button>
        </div>
      </header>

      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Logout Confirmation</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to log out of your account?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLogout}
              className="rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20]"
            >
              Logout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}