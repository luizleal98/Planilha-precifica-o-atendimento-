import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { TrendingUp, Award, Activity } from 'lucide-react';

export default function AnalyticsView() {
  const { token } = useAuth();
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/analytics', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setAnalytics(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  if (loading || !analytics) {
    return <div className="p-8 text-center text-teal-600 font-bold">Processando previsões e algoritmos de faturamento...</div>;
  }

  const { financial_model } = analytics;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
          <TrendingUp className="h-7 w-7 text-teal-600" />
          <span>Inteligência Analítica & Previsões</span>
        </h2>
        <p className="text-sm text-slate-500 mt-1">Previsões baseadas em estatísticas de consumo, necessidades de capital e projeções de faturamento.</p>
      </div>

      {/* DETAILED FINANCIAL FORECAST CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-400 uppercase tracking-wider mb-4">Projeção de Faturamento Domiciliar</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Faturamento Mensal Estimado</span>
                <span className="text-xl font-black text-emerald-600">R$ {financial_model.projections.monthly_revenue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-t pt-3">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Faturamento Anual Projetado</span>
                <span className="text-xl font-black text-emerald-700">R$ {financial_model.projections.annual_revenue.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-700 text-xs border">
            <p className="font-bold flex items-center space-x-1">
              <Activity className="h-4 w-4 text-emerald-500" />
              <span>Base de Cálculo Inteligente</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Computado considerando 3 atendimentos domiciliares por semana (12 por mês) utilizando a receita de custo completo.</p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-sm text-slate-400 uppercase tracking-wider mb-4">Demanda Estimada de Capital de Giro</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Necessidade Mensal de Reposição</span>
                <span className="text-xl font-black text-amber-600">R$ {financial_model.projections.capital_reinvestment_needed_monthly.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center border-t pt-3">
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Projeção de Lucro Líquido Mensal</span>
                <span className="text-xl font-black text-teal-600">R$ {financial_model.projections.monthly_profit.toFixed(2)}</span>
              </div>
            </div>
          </div>
          <div className="mt-6 p-4 rounded-xl bg-slate-50 dark:bg-slate-700 text-xs border">
            <p className="font-bold flex items-center space-x-1">
              <Award className="h-4 w-4 text-teal-500" />
              <span>Garantia de Margens</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Permite a autossustentabilidade do estoque clínico utilizando a regra de 40% de reinvestimento e 40% de pro labore líquido.</p>
          </div>
        </div>
      </div>

      {/* CONSUMPTION MATRIX GRAPHICAL REPRESENTATION */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
        <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-4">Estrutura de Subtotais de Custo Mensal por Cenário</h3>

        <div className="space-y-6 mt-6">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="font-bold">1. Cenário Essencial (Apenas itens prioritários e básicos)</span>
              <span className="font-black text-teal-600">R$ {financial_model.cost_nature_breakdown.essential_monthly.toFixed(2)} / mês</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-4">
              <div className="bg-teal-600 h-4 rounded-full" style={{ width: '43%' }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="font-bold">2. Cenário Completo (Materiais Avançados + Coberturas de Prata e Alginato)</span>
              <span className="font-black text-indigo-600">R$ {financial_model.cost_nature_breakdown.total_monthly_completo.toFixed(2)} / mês</span>
            </div>
            <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-4">
              <div className="bg-indigo-600 h-4 rounded-full" style={{ width: '100%' }}></div>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-center">
          <div className="p-4 bg-slate-50 dark:bg-slate-700 rounded-xl border">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Custo Material / Atend. (Essencial)</p>
            <p className="text-sm font-black text-slate-800 dark:text-white mt-1">R$ {financial_model.unit_costs.essential_per_atend.toFixed(2)}</p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-700 rounded-xl border">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Preço Recomendado (Essencial)</p>
            <p className="text-sm font-black text-teal-600 mt-1">R$ {financial_model.pricing_matrix.essential.total_suggested.toFixed(2)}</p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-700 rounded-xl border">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Custo Material / Atend. (Completo)</p>
            <p className="text-sm font-black text-slate-800 dark:text-white mt-1">R$ {financial_model.unit_costs.completo_per_atend.toFixed(2)}</p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-700 rounded-xl border">
            <p className="text-[10px] text-slate-400 font-bold uppercase">Preço Recomendado (Completo)</p>
            <p className="text-sm font-black text-indigo-600 mt-1">R$ {financial_model.pricing_matrix.completo.total_suggested.toFixed(2)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
