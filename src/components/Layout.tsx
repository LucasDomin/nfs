import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  LayoutDashboard,
  Settings,
  FileStack,
  LogOut,
  Receipt,
  Search,
  ChevronDown,
  Plus,
} from 'lucide-react';
import { signOut } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

interface LayoutProps {
  children: React.ReactNode;
  title?: string;
  breadcrumb?: string[];
  actions?: React.ReactNode;
}

export function Layout({ children, title, breadcrumb, actions }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const menuItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { path: '/invoices/new', icon: FileText, label: 'Nova NFe' },
    { path: '/invoices', icon: Receipt, label: 'Histórico' },
    { path: '/templates', icon: FileStack, label: 'Templates' },
    { path: '/profile', icon: Settings, label: 'Perfil' },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <div className="flex h-screen" style={{ backgroundColor: 'var(--color-bg)' }}>
      {/* Sidebar */}
      <aside
        className="w-64 flex-shrink-0 flex flex-col border-r"
        style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
      >
        {/* Logo */}
        <div
          className="h-16 flex items-center gap-2.5 px-5 border-b"
          style={{ borderColor: 'var(--color-border)' }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #5eead4, #0d9488 70%)',
              boxShadow: '0 0 18px rgba(45,212,191,0.35)',
            }}
          >
            <span className="font-bold text-[13px]" style={{ color: '#062b27' }}>e</span>
          </div>
          <div className="leading-tight">
            <div className="font-semibold text-[14.5px] tracking-tight">ETUS NFe</div>
            <div className="text-[11px]" style={{ color: 'var(--color-text-dim)' }}>
              Fiscal Suite
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`nav-item ${active ? 'nav-item-active' : ''}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}

          <div className="pt-4 pb-1.5 px-3 text-[10.5px] uppercase tracking-wider"
            style={{ color: 'var(--color-text-dim)' }}>
            Atalhos
          </div>
          <Link to="/invoices/new" className="nav-item">
            <Plus className="w-4 h-4" />
            <span>Emitir nota</span>
          </Link>
          <Link to="/templates" className="nav-item">
            <FileStack className="w-4 h-4" />
            <span>Novo template</span>
          </Link>
        </nav>

        {/* User & Logout */}
        <div className="p-3 border-t" style={{ borderColor: 'var(--color-border)' }}>
          {user && (
            <div
              className="flex items-center gap-2.5 px-2 py-2 rounded-lg mb-1"
              style={{ backgroundColor: 'var(--color-surface-2)' }}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-semibold flex-shrink-0"
                style={{ backgroundColor: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}
              >
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-medium truncate">{user.name}</p>
                <p className="text-[11px] truncate" style={{ color: 'var(--color-text-dim)' }}>
                  {user.email}
                </p>
              </div>
            </div>
          )}
          <button onClick={handleLogout} className="nav-item w-full">
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className="h-16 flex items-center gap-3 px-6 border-b flex-shrink-0"
          style={{ borderColor: 'var(--color-border)', backgroundColor: 'var(--color-surface)' }}
        >
          <button
            type="button"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-[13px] border"
            style={{
              backgroundColor: 'var(--color-surface-2)',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text)',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--color-accent)' }}
            />
            ETUS Tecnologia
            <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--color-text-dim)' }} />
          </button>

          <div className="flex-1 max-w-xl relative">
            <Search
              className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-text-dim)' }}
            />
            <input
              type="text"
              placeholder="Buscar nota, cliente, CNPJ..."
              className="input pl-9 h-9 py-0"
            />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span className="badge badge-accent">Sandbox</span>
          </div>
        </header>

        {/* Page header (breadcrumb + title + actions) */}
        {(title || breadcrumb || actions) && (
          <div className="px-8 pt-6">
            {breadcrumb && breadcrumb.length > 0 && (
              <div
                className="flex items-center gap-1.5 text-[12px] mb-2"
                style={{ color: 'var(--color-text-dim)' }}
              >
                {breadcrumb.map((b, i) => (
                  <span key={i} className="flex items-center gap-1.5">
                    {i > 0 && <span>/</span>}
                    <span>{b}</span>
                  </span>
                ))}
              </div>
            )}
            <div className="flex items-end justify-between gap-4">
              {title && (
                <h1 className="text-[26px] font-semibold tracking-tight">{title}</h1>
              )}
              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
          </div>
        )}

        {/* Content */}
        <main className="flex-1 overflow-auto">
          <div className="px-8 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
