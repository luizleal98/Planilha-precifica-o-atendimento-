import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Settings, FileSpreadsheet, ArrowLeftRight } from 'lucide-react';

export default function StockView() {
  const { token } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [selectedMatId, setSelectedMatId] = useState('');
  const [txType, setTxType] = useState('Entrada');
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');

  const fetchStockData = async () => {
    try {
      const authHeader = { Authorization: `Bearer ${token}` };
      const [resMat, resTx] = await Promise.all([
        fetch('http://localhost:5001/api/materials', { headers: authHeader }),
        fetch('http://localhost:5001/api/stock/transactions', { headers: authHeader }),
      ]);
      if (resMat.ok && resTx.ok) {
        setMaterials(await resMat.json());
        setTransactions(await resTx.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockData();
  }, [token]);

  const handleTransactionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatId || qty <= 0) {
      alert('Selecione um material e insira uma quantidade válida.');
      return;
    }

    try {
      const res = await fetch('http://localhost:5001/api/stock/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          material_id: selectedMatId,
          type: txType,
          quantity: qty,
          notes,
        }),
      });

      if (res.ok) {
        setSelectedMatId('');
        setQty(1);
        setNotes('');
        fetchStockData();
        alert('Movimentação de estoque realizada e salva com sucesso!');
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao realizar movimentação');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando dados do estoque...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
          <Settings className="h-7 w-7 text-teal-600" />
          <span>Controle de Estoque Inteligente</span>
        </h2>
        <p className="text-sm text-slate-500 mt-1">Lançamento de movimentações (Entradas, Saídas, Perdas, Inventário) e conciliações.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* NEW MOVEMENT CARD */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center space-x-2">
            <ArrowLeftRight className="h-5 w-5 text-teal-600" />
            <span>Nova Movimentação</span>
          </h3>

          <form onSubmit={handleTransactionSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Material</label>
              <select
                value={selectedMatId}
                onChange={(e) => setSelectedMatId(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="">Selecione o insumo...</option>
                {materials.map(m => (
                  <option key={m.id} value={m.id}>{m.name} (Estoque: {m.stock_qty})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Tipo de Movimento</label>
              <select
                value={txType}
                onChange={(e) => setTxType(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="Entrada">Entrada (Compra/Ajuste)</option>
                <option value="Saída">Saída (Consumo Manual)</option>
                <option value="Perda">Perda (Dano/Extravio)</option>
                <option value="Troca">Troca</option>
                <option value="Vencimento">Vencimento / Descarte</option>
                <option value="Doação">Doação</option>
                <option value="Ajuste">Ajuste de Saldo</option>
                <option value="Inventário">Inventário Geral</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Quantidade</label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={qty}
                onChange={(e) => setQty(parseFloat(e.target.value) || 0)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Justificativa / Notas</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 h-20"
                placeholder="Por que está realizando essa movimentação?"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center space-x-2"
            >
              <span>Processar Movimento</span>
            </button>
          </form>
        </div>

        {/* LOG HISTORY */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <FileSpreadsheet className="h-5 w-5 text-teal-600" />
                <span>Histórico de Movimentações (Logs)</span>
              </h3>
              <a
                href="http://localhost:5001/api/reports/excel/estoque"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-teal-600 hover:underline flex items-center space-x-1"
              >
                <span>Exportar Planilha Completa</span>
              </a>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-700 max-h-[380px] overflow-y-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 uppercase font-bold border-b border-slate-100 dark:border-slate-700 sticky top-0">
                  <tr>
                    <th className="p-3">Data</th>
                    <th className="p-3">Material</th>
                    <th className="p-3">Tipo</th>
                    <th className="p-3 text-center">Qtd</th>
                    <th className="p-3">Usuário</th>
                    <th className="p-3">Observação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-600 dark:text-slate-300">
                  {transactions.map((tx: any) => (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                      <td className="p-3 text-[10px] text-slate-400">
                        {new Date(tx.date).toLocaleDateString('pt-BR')} {new Date(tx.date).toLocaleTimeString('pt-BR').substring(0, 5)}
                      </td>
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{tx.material_name}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          ['Entrada', 'Troca', 'Ajuste'].includes(tx.type)
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-red-50 text-red-700'
                        }`}>{tx.type}</span>
                      </td>
                      <td className="p-3 text-center font-bold">{tx.quantity}</td>
                      <td className="p-3 text-slate-500">{tx.user_name || 'Sistema'}</td>
                      <td className="p-3 text-[10px] text-slate-400">{tx.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
