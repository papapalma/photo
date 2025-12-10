import { Home, Camera, DollarSign, Users, FolderOpen, BarChart3, Receipt, Activity } from "lucide-react";
import { cn } from "./ui/utils";

interface SidebarProps {
  activeView: string;
  onNavigate: (view: string) => void;
  userRole?: 'admin' | 'treasurer' | 'secretary' | 'member';
}

interface NavItem {
  id: string;
  label: string;
  icon: any;
  roles?: string[];
}

export function Sidebar({ activeView, onNavigate, userRole = 'admin' }: SidebarProps) {
  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'files', label: 'Template', icon: FolderOpen, roles: ['admin', 'secretary', 'user'] },
    { id: 'sales', label: 'Sales & Inventory', icon: DollarSign, roles: ['admin', 'treasurer'] },
    { id: 'expenses', label: 'Expenses', icon: Receipt, roles: ['admin', 'treasurer'] },
    { id: 'user-logs', label: 'User Logs', icon: Activity, roles: ['admin'] },
    { id: 'admin-users', label: 'Manage Users', icon: Users, roles: ['admin'] },
  ];

  const filteredItems = navItems.filter(item => 
    !item.roles || item.roles.includes(userRole)
  );

  return (
    <aside className="hidden md:flex w-60 bg-white border-r border-gray-200 flex-col h-full flex-shrink-0">
      <div className="p-6 border-b border-gray-200 flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2E7D32] to-[#1B5E20] flex items-center justify-center">
            <Camera className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-[#2E7D32]">ITS Photobooth</h3>
            <p className="text-xs text-gray-500">Management System</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all",
                isActive 
                  ? "bg-[#2E7D32] text-white shadow-md" 
                  : "text-gray-700 hover:bg-gray-100"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-sm">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-200 flex-shrink-0">
        <div className="text-xs text-gray-500 text-center">
          <p>© 2025 ITS</p>
          <p>Version 1.0.0</p>
        </div>
      </div>
    </aside>
  );
}