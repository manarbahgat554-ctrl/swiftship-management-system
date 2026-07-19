
import { useLocation } from 'react-router-dom';
import { Bell, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';


const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/shipments': 'Shipments',
  '/agents': 'Delivery Agents',
  '/tracking': 'Live Map',
  '/invoices': 'Invoices',
  '/reports': 'Reports',
  '/users': 'User Management',
  '/notifications': 'Notifications',
};

export function TopBar() {
  const location = useLocation();
  const { unreadCount, currentUser } = useApp();

  const getTitle = () => {
    if (location.pathname.startsWith('/shipments/')) return 'Shipment Detail';
    return PAGE_TITLES[location.pathname] ?? 'SwiftShip';
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{getTitle()}</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative hidden sm:block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tracking number..."
            className="pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white w-56 transition-all"
          />
        </div>

        <button className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors">
          <Bell size={18} />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {currentUser && (
          <div className="flex items-center gap-2 pl-3 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm">
              {currentUser.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div className="hidden md:block text-right">
              <div className="text-sm font-medium text-slate-900 leading-none">{currentUser.full_name.split(' ')[0]}</div>
              <div className="text-xs text-slate-500 mt-0.5 capitalize">{currentUser.role.replace('_', ' ')}</div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
