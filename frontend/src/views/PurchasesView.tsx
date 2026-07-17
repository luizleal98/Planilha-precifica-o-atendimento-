import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ShoppingCart, ExternalLink, Printer, CheckCircle, Package } from 'lucide-react';

export default function PurchasesView() {
  const { token } = useAuth();
  const [purchaseList, setPurchaseList] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchPurchaseList = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/purchases/list', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setPurchaseList(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchaseList();
  }, [token]);

  const handleCompletePurchase = async (supplierId: string, items: any[]) => {
    if (!window.confirm('Deseja dar baixa automática nestes itens e registrar no financeiro como COMPRADO?')) return;
    try {
      const formattedItems = items.map(item => ({
        material_id: item.id,
        quantity: item.packs_to_buy * item.qty_per_package,
        price_paid: item.price_unit,
      }));

      const res = await fetch('http://localhost:5001/api/purchases', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          supplier_id: supplierId === 'unassigned' ? null : supplierId,
          items: formattedItems,
          total_cost: items.reduce((sum, item) => sum + item.estimated_cost, 0),
        }),
      });

      if (res.ok) {
        alert('Compra registrada! Estoques atualizados e fluxo de caixa debitado.');
        fetchPurchaseList();
      } else {
        alert('Erro ao registrar compra.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Gerando lista inteligente de compras...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <ShoppingCart className="h-7 w-7 text-teal-600" />
            <span>Lista Inteligente de Compras</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Sugerido automaticamente para reposição com base no Estoque Mínimo e Ideal.</p>
        </div>

        <div className="flex space-x-2 mt-4 md:mt-0">
          <a
            href="http://localhost:5001/api/reports/pdf/compras"
            target="_blank"
            rel="noreferrer"
            className="bg-white text-teal-700 font-bold text-xs px-4 py-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 flex items-center space-x-1 shadow-sm"
          >
            <Printer className="h-4 w-4" />
            <span>Imprimir Plano Reposição (PDF)</span>
          </a>
        </div>
      </div>

      {/* OVERALL STATISTICS SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Custo Total de Reposição</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">R$ {purchaseList.total_estimated.toFixed(2)}</p>
          <span className="text-[10px] text-teal-600 font-bold bg-teal-50 dark:bg-teal-950 px-2 py-0.5 rounded">Investimento Estimado</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Qtd Itens a Comprar</p>
          <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">{purchaseList.total_items} Embalagens</p>
          <span className="text-[10px] text-slate-400">Total agrupado</span>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Economia Média Estimada</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">12.5%</p>
          <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded">Compra Agrupada / Atacado</span>
        </div>
      </div>

      {/* GROUPS BY SUPPLIERS */}
      {purchaseList.suppliers_lists.length === 0 ? (
        <div className="bg-white dark:bg-slate-800 p-12 text-center rounded-2xl border text-slate-400 font-semibold">
          Excelente! Nenhum item de estoque está abaixo do mínimo técnico. Nenhuma compra necessária.
        </div>
      ) : (
        <div className="space-y-6">
          {purchaseList.suppliers_lists.map((group: any) => (
            <div key={group.supplier_id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
              <div className="bg-slate-50 dark:bg-slate-700 p-4 flex flex-col sm:flex-row justify-between sm:items-center border-b dark:border-slate-600 gap-3">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800 dark:text-white flex items-center space-x-2">
                    <Package className="h-5 w-5 text-teal-600" />
                    <span>Fornecedor: {group.supplier_name}</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Total de itens: {group.items.length}</p>
                </div>

                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-semibold">Subtotal Estimado: </span>
                    <span className="text-sm font-black text-teal-600 dark:text-teal-400">R$ {group.supplier_total.toFixed(2)}</span>
                  </div>
                  <button
                    onClick={() => handleCompletePurchase(group.supplier_id, group.items)}
                    className="bg-emerald-500 hover:bg-emerald-600 text-slate-900 text-xs font-bold py-1.5 px-3 rounded-lg shadow-sm flex items-center space-x-1"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>Concluir Compra</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase font-bold text-[10px] border-b">
                    <tr>
                      <th className="p-3">Insumo</th>
                      <th className="p-3">Categoria</th>
                      <th className="p-3 text-center">Estoque Atual</th>
                      <th className="p-3 text-center">Mín / Ideal</th>
                      <th className="p-3 text-center">Falta</th>
                      <th className="p-3 text-center">Packs a Comprar</th>
                      <th className="p-3 text-right">Preço Estimado</th>
                      <th className="p-3 text-right">Subtotal</th>
                      <th className="p-3 text-center">Link Direto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {group.items.map((item: any) => (
                      <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-700">
                        <td className="p-3 font-bold text-slate-900 dark:text-white">{item.name}</td>
                        <td className="p-3 text-slate-400">{item.category}</td>
                        <td className="p-3 text-center font-bold text-red-500">{item.stock_qty}</td>
                        <td className="p-3 text-center text-slate-500">{item.stock_min} / {item.stock_ideal}</td>
                        <td className="p-3 text-center font-bold">{item.needed_qty}</td>
                        <td className="p-3 text-center font-bold">{item.packs_to_buy}</td>
                        <td className="p-3 text-right">R$ {(item.ad_price || 0).toFixed(2)}</td>
                        <td className="p-3 text-right font-black text-teal-600">R$ {item.estimated_cost.toFixed(2)}</td>
                        <td className="p-3 text-center">
                          {item.link_ml ? (
                            <a
                              href={item.link_ml}
                              target="_blank"
                              rel="noreferrer"
                              className="text-teal-600 hover:underline font-bold flex items-center justify-center space-x-1"
                            >
                              <span>Comprar</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <a
                              href={item.link_google || `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(item.name)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-slate-400 hover:underline flex items-center justify-center space-x-1"
                            >
                              <span>Buscar</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
