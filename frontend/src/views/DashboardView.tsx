import React, { useEffect, useState } from 'react';
import { TrendingUp, Package, AlertTriangle, ArrowUpRight, Printer, Bell } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function DashboardView({ onNavigate }: { onNavigate: (tab: string) => void }) {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState<any>(null);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const authHeader = { Authorization: `Bearer ${token}` };
      const [resAnal, resAlerts] = await Promise.all([
        fetch('http://localhost:5001/api/analytics', { headers: authHeader }),
        fetch('http://localhost:5001/api/alerts', { headers: authHeader }),
      ]);
      if (resAnal.ok && resAlerts.ok) {
        setAnalytics(await resAnal.json());
        setAlerts(await resAlerts.json());
      }
    } catch (err) {
      console.error('Failed to load dashboard statistics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  if (loading || !analytics) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando dados do painel principal...</div>;
  }

  const { stock_metrics, rankings, financial_model } = analytics;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome & Global Information Banner */}
      <div className="bg-gradient-to-r from-teal-700 to-emerald-800 text-white p-6 rounded-2xl shadow-lg flex flex-col md:flex-row md:justify-between md:items-center space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Olá, Dr. Luiz Henrique!</h2>
          <p className="text-teal-100 text-sm mt-1">Bem-vindo de volta ao Wound Care ERP. Veja o balanço geral do consultório.</p>
          <div className="flex items-center space-x-2 mt-3 text-xs bg-teal-800 bg-opacity-40 border border-teal-600 rounded-lg p-2 w-max text-teal-100">
            <span>COREN-RJ 975106-ENF</span>
            <span>•</span>
            <span>luizhenriquedelimaleal@gmail.com</span>
          </div>
        </div>
        <div className="flex space-x-2">
          <a
            href="http://localhost:5001/api/reports/pdf/estoque"
            target="_blank"
            rel="noreferrer"
            className="bg-white text-teal-800 font-semibold text-xs px-4 py-2 rounded-lg hover:bg-slate-100 flex items-center space-x-1 border border-teal-600 shadow"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir Estoque</span>
          </a>
          <button
            onClick={() => onNavigate('calculator')}
            className="bg-emerald-500 text-white font-semibold text-xs px-4 py-2 rounded-lg hover:bg-emerald-600 flex items-center space-x-1 shadow"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Simular Procedimento</span>
          </button>
        </div>
      </div>

      {/* Primary KPI Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Preço Médio Atendimento</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              R$ {financial_model.pricing_matrix.completo.total_suggested.toFixed(2)}
            </p>
            <span className="text-[10px] text-teal-600 font-bold bg-teal-50 dark:bg-teal-950 px-1.5 py-0.5 rounded">Preço Recomendado</span>
          </div>
          <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-900 text-teal-600 dark:text-teal-300">
            <TrendingUp className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Faturamento Estimado</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              R$ {financial_model.projections.monthly_revenue.toFixed(2)}
            </p>
            <span className="text-[10px] text-slate-400 font-bold">12 Atendimentos / Mês</span>
          </div>
          <div className="p-3 rounded-2xl bg-teal-50 dark:bg-teal-900 text-teal-600 dark:text-teal-300">
            <ArrowUpRight className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Investimento Estoque</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              R$ {stock_metrics.total_investment.toFixed(2)}
            </p>
            <span className="text-[10px] text-slate-400">Total Pago de Custo</span>
          </div>
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300">
            <Package className="h-6 w-6" />
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Itens em Falta / Críticos</p>
            <p className="text-2xl font-black text-red-600 mt-1">
              {stock_metrics.below_min_count}
            </p>
            <span className="text-[10px] text-red-400 font-bold bg-red-50 dark:bg-red-950 px-1.5 py-0.5 rounded">Requer Compra Urgente</span>
          </div>
          <div className="p-3 rounded-2xl bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-300">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Stock Alerts list & Critical Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Bell className="h-5 w-5 text-amber-500 animate-pulse" />
              <span>Alertas e Notificações de Reposição</span>
            </h3>
            <button onClick={() => onNavigate('stock')} className="text-teal-600 hover:underline text-xs font-semibold">
              Gerenciar Estoque
            </button>
          </div>
          {alerts.length === 0 ? (
            <div className="p-6 text-center text-slate-400 text-sm">Sem alertas ativos! Seu consultório está devidamente abastecido.</div>
          ) : (
            <div className="space-y-3">
              {alerts.slice(0, 5).map((alert: any) => (
                <div key={alert.id} className="p-4 rounded-xl bg-amber-50 dark:bg-slate-700 border-l-4 border-amber-500 flex justify-between items-start">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-amber-300">{alert.type}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{alert.message}</p>
                  </div>
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded uppercase">
                    Qtd: {alert.stock_qty || 0}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Metas e Margens de Lucro</h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Margem de Lucro Est.</span>
                <span>40%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-teal-600 h-2 rounded-full" style={{ width: '40%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Reinvestimento Planejado</span>
                <span>40%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-emerald-500 h-2 rounded-full" style={{ width: '40%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <span>Taxas & Deslocamentos</span>
                <span>20%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full" style={{ width: '20%' }}></div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-xl bg-teal-50 dark:bg-teal-950 border border-teal-100 dark:border-teal-900 text-xs text-teal-800 dark:text-teal-200">
            <p className="font-bold">Nota do Especialista:</p>
            <p className="mt-1">Preços baseados em indexação automática do Mercado Livre. Sempre confira e valide prazos de validade e registros ANVISA antes do uso clínico.</p>
          </div>
        </div>
      </div>

      {/* Materials Rankings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Ranked Turnover */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Itens Mais Utilizados (Giro)</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {rankings.high_turnover.map((item: any, idx: number) => (
              <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                <span className="bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full">{item.qty} un/mês</span>
              </div>
            ))}
          </div>
        </div>

        {/* Ranked Expensive */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Itens Mais Caros (Unitário)</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {rankings.most_expensive.map((item: any, idx: number) => (
              <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                <span className="text-slate-900 dark:text-white font-black">R$ {item.price.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Ranked Financial Impact */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h4 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Maior Impacto Financeiro (Compra)</h4>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {rankings.high_financial_impact.map((item: any, idx: number) => (
              <div key={idx} className="py-2.5 flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{item.name}</span>
                <span className="text-amber-600 font-black">R$ {item.impact.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
