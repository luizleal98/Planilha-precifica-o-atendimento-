import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import {
  LayoutDashboard, ClipboardList, Package, ShoppingCart,
  DollarSign, TrendingUp, Users, Settings, LogOut, Sun, Moon, Menu, Calculator
} from 'lucide-react';

import DashboardView from './views/DashboardView';
import CalculatorView from './views/CalculatorView';
import ProceduresView from './views/ProceduresView';
import MaterialsView from './views/MaterialsView';
import StockView from './views/StockView';
import PurchasesView from './views/PurchasesView';
import FinanceView from './views/FinanceView';
import PatientsView from './views/PatientsView';
import AnalyticsView from './views/AnalyticsView';

export default function AppContent() {
  const { user, login, logout, error } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="flex justify-center text-teal-600 mb-2">
            <Calculator className="h-12 w-12" />
          </div>
          <h2 className="text-center text-3xl font-extrabold text-slate-900">
            Wound Care ERP
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600">
            Gestão Inteligente de Curativos & Consultórios
          </p>
          <p className="text-center text-xs text-slate-400 mt-1">
            Prof. Luiz Henrique de Lima Leal — COREN-RJ 975106-ENF
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-slate-200">
            <form onSubmit={(e) => { e.preventDefault(); login(username, password); }} className="space-y-6">
              {error && (
                <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded text-sm text-red-700">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium text-slate-700">Usuário</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm"
                  placeholder="Ex: admin"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">Senha</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-teal-500 focus:border-teal-500 sm:text-sm"
                  placeholder="••••••"
                />
              </div>

              <div>
                <button
                  type="submit"
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
                >
                  Entrar no Sistema
                </button>
              </div>
            </form>
            <div className="mt-6 text-center text-xs text-slate-400">
              Dica: use usuário <strong>admin</strong> e senha <strong>123456</strong>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['Administrador', 'Enfermeiro', 'Técnico', 'Assistente', 'Financeiro', 'Somente leitura'] },
    { id: 'calculator', label: 'Calculadora', icon: Calculator, roles: ['Administrador', 'Enfermeiro', 'Técnico', 'Financeiro'] },
    { id: 'procedures', label: 'Procedimentos', icon: ClipboardList, roles: ['Administrador', 'Enfermeiro', 'Somente leitura'] },
    { id: 'materials', label: 'Lista de Materiais', icon: Package, roles: ['Administrador', 'Enfermeiro', 'Assistente', 'Financeiro', 'Somente leitura'] },
    { id: 'stock', label: 'Controle de Estoque', icon: Settings, roles: ['Administrador', 'Enfermeiro', 'Técnico', 'Assistente', 'Financeiro'] },
    { id: 'purchases', label: 'Lista de Compras', icon: ShoppingCart, roles: ['Administrador', 'Financeiro', 'Enfermeiro'] },
    { id: 'finance', label: 'Financeiro', icon: DollarSign, roles: ['Administrador', 'Financeiro'] },
    { id: 'patients', label: 'Pacientes', icon: Users, roles: ['Administrador', 'Enfermeiro', 'Técnico', 'Assistente', 'Somente leitura'] },
    { id: 'analytics', label: 'Inteligência Analítica', icon: TrendingUp, roles: ['Administrador', 'Enfermeiro', 'Financeiro', 'Somente leitura'] },
  ];

  const filteredNavItems = navItems.filter(item => item.roles.includes(user.role));

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard': return <DashboardView onNavigate={setActiveTab} />;
      case 'calculator': return <CalculatorView />;
      case 'procedures': return <ProceduresView />;
      case 'materials': return <MaterialsView />;
      case 'stock': return <StockView />;
      case 'purchases': return <PurchasesView />;
      case 'finance': return <FinanceView />;
      case 'patients': return <PatientsView />;
      case 'analytics': return <AnalyticsView />;
      default: return <DashboardView onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className={darkMode ? 'dark text-slate-100 bg-slate-900 min-h-screen' : 'text-slate-800 bg-slate-50 min-h-screen'}>
      {/* HEADER */}
      <header className="bg-teal-700 text-white shadow-md py-4 px-6 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center space-x-3">
          <Menu className="h-6 w-6 cursor-pointer hover:opacity-85 lg:block" onClick={() => setSidebarOpen(!sidebarOpen)} />
          <h1 className="text-xl font-bold tracking-tight flex items-center">
            <span className="bg-white text-teal-700 rounded p-1 mr-2 text-sm font-black">Wound</span> Care ERP
          </h1>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="p-1.5 rounded-full hover:bg-teal-800 text-white focus:outline-none"
            title="Alternar Modo Escuro"
          >
            {darkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>

          <div className="text-right hidden sm:block">
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-teal-200">{user.role}</p>
          </div>

          <button
            onClick={logout}
            className="bg-teal-800 hover:bg-teal-900 px-3 py-1.5 rounded text-xs font-semibold flex items-center space-x-1 border border-teal-600 shadow"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden md:inline">Sair</span>
          </button>
        </div>
      </header>

      <div className="flex">
        {/* SIDEBAR */}
        <aside className={`${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden'} bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transition-all duration-300 min-h-[calc(100vh-68px)] sticky top-[68px] z-40 shadow-sm`}>
          <div className="p-4 border-b border-slate-100 dark:border-slate-700">
            <div className="flex items-center space-x-2">
              <div className="bg-teal-100 text-teal-800 rounded-full h-8 w-8 flex items-center justify-center font-bold text-sm">
                RT
              </div>
              <div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Profissional RT</p>
                <p className="text-xs font-semibold text-teal-600">Luiz Henrique</p>
                <p className="text-[10px] text-slate-400">COREN-RJ 975106-ENF</p>
              </div>
            </div>
          </div>
          <nav className="p-3 space-y-1">
            {filteredNavItems.map((item) => {
              const IconComp = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center space-x-3 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors duration-200 ${
                    isActive
                      ? 'bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-400'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <IconComp className={`h-5 w-5 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* MAIN BODY CONTAINER */}
        <main className="flex-1 p-6 md:p-8 overflow-x-hidden min-h-[calc(100vh-68px)] bg-slate-50 dark:bg-slate-900">
          {renderView()}
        </main>
      </div>
    </div>
  );
}
