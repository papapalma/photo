import { Home, Camera, DollarSign, Users, FolderOpen, BarChart3, Receipt, Activity } from "lucide-react";
import { cn } from "./ui/utils";

interface MobileNavProps {
  activeView: string;
  onNavigate: (view: string) => void;
  userRole?: 'admin' | 'treasurer' | 'secretary' | 'member';
}

interface NavItem {
  id: string;
  label: string;
  icon: any;
  roles?: string[];
  priority?: number; // Higher priority items shown first on mobile
}

export function MobileNav({ activeView, onNavigate, userRole = 'admin' }: MobileNavProps) {
  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Home, roles: ['admin', 'treasurer', 'secretary', 'user'], priority: 1 },
    { id: 'photobooth', label: 'Photobooth', icon: Camera, roles: ['admin', 'secretary', 'user'], priority: 2 },
    { id: 'files', label: 'Files', icon: FolderOpen, roles: ['admin', 'secretary', 'user'], priority: 5 },
    { id: 'sales', label: 'Sales', icon: DollarSign, roles: ['admin', 'treasurer'], priority: 3 },
    { id: 'user-logs', label: 'Logs', icon: Activity, roles: ['admin'], priority: 6 },
  ];

  const filteredItems = navItems
    .filter(item => !item.roles || item.roles.includes(userRole))
    .sort((a, b) => (a.priority || 99) - (b.priority || 99))
    .slice(0, 5); // Show max 5 items for mobile

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50">
      <div className="flex items-center justify-around px-2 py-2 safe-bottom">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-xl transition-all min-w-[60px]",
                isActive 
                  ? "text-[#2E7D32]" 
                  : "text-gray-600"
              )}
            >
              <Icon className={cn(
                "w-6 h-6",
                isActive && "scale-110"
              )} />
              <span className="text-xs">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}