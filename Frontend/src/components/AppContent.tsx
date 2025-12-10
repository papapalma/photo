import { useState } from "react";
import { useAuth, useRole } from '../contexts/AuthContext';
import { Sidebar } from "./Sidebar";
import { MobileNav } from "./MobileNav";
import { Topbar } from "./Topbar";
import { LandingPage } from "./LandingPage";
import DashboardPage from "./dashboard/DashboardPage";
import PhotoboothPage from "./photobooth/PhotoboothPage";
import { SalesPage } from "./sales/SalesPage";
import { ExpensesPage } from "./expenses/ExpensesPage";
import { MembersPage } from "./members/MembersPage";
import { FilesPage } from "./files/FilesPage";
import ErrorBoundary from './ErrorBoundary';
import { TreasurerDashboard } from "./treasurer/TreasurerDashboard";
import { SecretaryDashboard } from "./secretary/SecretaryDashboard";
import { UserLogsPage } from "./admin/UserLogsPage";
import ManageUsersPage from "./admin/ManageUsersPage";

type ViewType = 
  | 'dashboard' 
  | 'photobooth' 
  | 'sales' 
  | 'expenses'
  | 'members' 
  | 'files' 
  | 'user-logs'
  | 'admin-users';

export function AppContent() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isAdmin, isTreasurer, isSecretary } = useRole();
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');

  const getPageTitle = () => {
    switch (currentView) {
      case 'dashboard': return 'Dashboard';
      case 'photobooth': return 'Photobooth Studio';
      case 'sales': return 'Sales & Inventory';
      case 'expenses': return 'Expenses';
  case 'members': return 'User Management';
      case 'files': return 'File Management';
      case 'user-logs': return 'User Logs';
      case 'admin-users': return 'Manage Users';
      default: return 'Dashboard';
    }
  };

  const handleNavigation = (view: string) => {
    setCurrentView(view as ViewType);
  };

  const handleLogin = () => {
    // Login is handled by AuthContext, this just triggers a re-render
    // by checking isAuthenticated
  };

  const renderContent = () => {
    if (!user) return null;

    switch (currentView) {
      case 'dashboard':
        if (isTreasurer()) return <TreasurerDashboard />;
        if (isSecretary()) return <SecretaryDashboard />;
        return <DashboardPage />;
      case 'photobooth':
        return <PhotoboothPage />;
      case 'sales':
        return <SalesPage />;
      case 'expenses':
        return <ExpensesPage />;
      case 'members':
        return <MembersPage />;
      case 'files':
        return (
          <ErrorBoundary>
            <FilesPage />
          </ErrorBoundary>
        );
      case 'user-logs':
        return <UserLogsPage />;
      case 'admin-users':
        if (!isAdmin()) return <DashboardPage />;
        return (
          <ErrorBoundary>
            <ManageUsersPage />
          </ErrorBoundary>
        );
      default:
        return <DashboardPage />;
    }
  };

  if (!isAuthenticated) {
    return <LandingPage onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar 
        activeView={currentView} 
        onNavigate={handleNavigation}
        userRole={user?.role || 'member'}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar 
          title={getPageTitle()}
          userRole={user?.role || 'member'}
          userName={user?.name || 'User'}
          onLogout={logout}
        />
        
        <main className="flex-1 overflow-auto bg-gray-50">
          <div className="h-full">
            {renderContent()}
          </div>
        </main>
      </div>
      
      <MobileNav 
        activeView={currentView} 
        onNavigate={handleNavigation}
        userRole={user?.role || 'member'}
      />
    </div>
  );
}