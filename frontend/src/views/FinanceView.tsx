import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { DollarSign, ArrowUpRight, ArrowDownRight, Printer, Plus } from 'lucide-react';

export default function FinanceView() {
  const { token } = useAuth();
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [txType, setTxType] = useState('Despesa');
  const [category, setCategory] = useState('Custos Fixos');
  const [amount, setAmount] = useState(0);
  const [description, setDescription] = useState('');

  const fetchFinanceSummary = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/finance/summary', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSummary(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceSummary();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !category) {
      alert('Preencha os valores corretamente');
      return;
    }

    try {
      const res = await fetch('http://localhost:5001/api/finance/cashflow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          type: txType,
          category,
          amount,
          description,
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setAmount(0);
        setDescription('');
        fetchFinanceSummary();
        alert('Movimentação financeira lançada com sucesso!');
      } else {
        alert('Erro ao lançar movimentação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading || !summary) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando livro de fluxo de caixa...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <DollarSign className="h-7 w-7 text-teal-600" />
            <span>Gestão Financeira & Caixa</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Livro razão, fluxo de caixa, tributações e amortização de custos operacionais.</p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg flex items-center space-x-1"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Lançamento</span>
          </button>
          <a
            href="http://localhost:5001/api/reports/pdf/financeiro"
            target="_blank"
            rel="noreferrer"
            className="bg-white text-slate-700 font-bold text-xs px-4 py-2.5 rounded-lg border hover:bg-slate-50 flex items-center space-x-1 shadow-sm"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir PDF</span>
          </a>
        </div>
      </div>

      {/* FINANCE HIGHLIGHTS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Receita Acumulada</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">R$ {summary.total_revenue.toFixed(2)}</p>
            <span className="text-[10px] text-emerald-600 font-bold flex items-center space-x-0.5 mt-1">
              <ArrowUpRight className="h-3 w-3" />
              <span>Entradas brutas</span>
            </span>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-full">
            <ArrowUpRight className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Despesa Acumulada</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">R$ {summary.total_expense.toFixed(2)}</p>
            <span className="text-[10px] text-red-600 font-bold flex items-center space-x-0.5 mt-1">
              <ArrowDownRight className="h-3 w-3" />
              <span>Saídas gerais</span>
            </span>
          </div>
          <div className="p-3 bg-red-50 dark:bg-red-950 text-red-600 rounded-full">
            <ArrowDownRight className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Balanço / Lucro Líquido</p>
            <p className={`text-2xl font-black mt-1 ${summary.net_profit >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              R$ {summary.net_profit.toFixed(2)}
            </p>
            <span className="text-[10px] text-slate-400">Total líquido</span>
          </div>
          <div className={`p-3 rounded-full ${summary.net_profit >= 0 ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
            <DollarSign className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* FINANCE ENTRIES LIST */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-4 border-b">
          <h3 className="font-bold text-sm text-slate-800 dark:text-white">Últimos Lançamentos do Fluxo de Caixa</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-200 uppercase font-bold">
              <tr>
                <th className="p-3.5">Data / Hora</th>
                <th className="p-3.5">Tipo</th>
                <th className="p-3.5">Categoria</th>
                <th className="p-3.5 text-right">Valor</th>
                <th className="p-3.5">Descrição</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {summary.transactions.map((tx: any) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700">
                  <td className="p-3.5 text-[10px] text-slate-400">
                    {new Date(tx.date).toLocaleDateString('pt-BR')} {new Date(tx.date).toLocaleTimeString('pt-BR').substring(0, 5)}
                  </td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-0.5 rounded font-black text-[10px] ${
                      tx.type === 'Receita' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}>{tx.type}</span>
                  </td>
                  <td className="p-3.5 font-semibold">{tx.category}</td>
                  <td className="p-3.5 text-right font-black">R$ {tx.amount.toFixed(2)}</td>
                  <td className="p-3.5 text-slate-500">{tx.description || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANUAL ENTRY MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl w-full max-w-md border dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Lançar Movimentação Financeira</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Tipo</label>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                >
                  <option value="Despesa">Despesa (Saída)</option>
                  <option value="Receita">Receita (Entrada)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                >
                  <option value="Custos Fixos">Custos Fixos (Aluguel, Software, Energia)</option>
                  <option value="Custos Variáveis">Custos Variáveis (Transporte, Combustível, Luvas)</option>
                  <option value="Compra de Material">Compra de Material</option>
                  <option value="Imposto">Imposto / Tributos</option>
                  <option value="Comissão">Comissão / Repasse</option>
                  <option value="Atendimento">Receitas de Atendimento Domiciliar</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Valor (R$)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Descrição / Justificativa</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700 h-20"
                  placeholder="Justificativa do lançamento"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="py-2 px-4 border rounded-lg text-sm font-bold bg-slate-100 hover:bg-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-lg text-sm"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
