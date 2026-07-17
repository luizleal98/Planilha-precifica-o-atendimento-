import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Package, Search, ExternalLink } from 'lucide-react';

export default function MaterialsView() {
  const { token } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [filteredMaterials, setFilteredMaterials] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');

  const fetchMaterials = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/materials', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMaterials(data);
        setFilteredMaterials(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, [token]);

  // Apply real-time search & filters
  useEffect(() => {
    let result = materials;

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(m =>
        (m.name || '').toLowerCase().includes(q) ||
        (m.brand || '').toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        (m.internal_code || '').toLowerCase().includes(q) ||
        (m.lot || '').toLowerCase().includes(q) ||
        (m.anvisa_register || '').toLowerCase().includes(q)
      );
    }

    if (selectedCategory) {
      result = result.filter(m => m.category === selectedCategory);
    }

    if (selectedPriority) {
      result = result.filter(m => m.priority === selectedPriority);
    }

    setFilteredMaterials(result);
  }, [searchQuery, selectedCategory, selectedPriority, materials]);

  const categories = Array.from(new Set(materials.map(m => m.category)));
  const priorities = Array.from(new Set(materials.map(m => m.priority).filter(Boolean)));

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando banco de dados de materiais...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <Package className="h-7 w-7 text-teal-600" />
            <span>Cadastro Completo de Materiais</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Busca inteligente de insumos e monitoramento de canais de compras diretas.</p>
        </div>
      </div>

      {/* SEARCH AND FILTERS ROW */}
      <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-2.5 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="Pesquisar por nome, marca, código, lote ou registro ANVISA..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 w-full border border-slate-300 rounded-xl bg-slate-50 dark:bg-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex space-x-3">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="border border-slate-300 rounded-xl p-2 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
          >
            <option value="">Todas as Categorias</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="border border-slate-300 rounded-xl p-2 bg-slate-50 dark:bg-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
          >
            <option value="">Todas as Prioridades</option>
            {priorities.map(prio => (
              <option key={prio} value={prio}>{prio}</option>
            ))}
          </select>
        </div>
      </div>

      {/* MATERIALS TABLE / GRID */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-200 uppercase font-bold border-b border-slate-100 dark:border-slate-700">
              <tr>
                <th className="p-4">Item / Código</th>
                <th className="p-4">Categoria</th>
                <th className="p-4">Prioridade</th>
                <th className="p-4">Fabricante / Lote</th>
                <th className="p-4 text-right">Preço Unit.</th>
                <th className="p-4 text-center">Estoque Atual</th>
                <th className="p-4 text-center">Canais de Compra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-600 dark:text-slate-300">
              {filteredMaterials.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">Nenhum material hospitalar encontrado com os filtros aplicados.</td>
                </tr>
              ) : (
                filteredMaterials.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                    <td className="p-4">
                      <div className="font-bold text-slate-900 dark:text-white">{m.name}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{m.internal_code || 'Sem cód. interno'} • Reg. ANVISA: {m.anvisa_register || 'Isento'}</div>
                    </td>
                    <td className="p-4">
                      <span className="bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 px-2.5 py-1 rounded-full font-semibold">{m.category}</span>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                        m.priority === 'Essencial' ? 'bg-red-50 text-red-700' :
                        m.priority === 'Condicional' ? 'bg-amber-50 text-amber-700' :
                        'bg-slate-50 text-slate-700'
                      }`}>{m.priority || 'N/A'}</span>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold">{m.brand || 'Genérico'}</div>
                      <div className="text-[10px] text-slate-400">Lote: {m.lot || 'N/D'} • Val: {m.validity_date || 'N/D'}</div>
                    </td>
                    <td className="p-4 text-right font-black text-slate-900 dark:text-white">
                      R$ {m.price_unit.toFixed(2)}
                    </td>
                    <td className="p-4 text-center font-bold">
                      <span className={`${m.stock_qty <= m.stock_min ? 'text-red-500 font-extrabold' : 'text-emerald-600'}`}>
                        {m.stock_qty} / {m.stock_min}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center space-x-2">
                        {m.link_ml && (
                          <a
                            href={m.link_ml}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-yellow-100 hover:bg-yellow-200 text-yellow-800 text-[10px] px-2 py-1 rounded font-bold flex items-center space-x-1"
                            title="Mercado Livre"
                          >
                            <span>ML</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {m.link_amazon && (
                          <a
                            href={m.link_amazon}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-orange-100 hover:bg-orange-200 text-orange-800 text-[10px] px-2 py-1 rounded font-bold flex items-center space-x-1"
                            title="Amazon"
                          >
                            <span>AZ</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {!m.link_ml && !m.link_amazon && (
                          <a
                            href={m.link_google || `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(m.name)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] px-2 py-1 rounded font-bold flex items-center space-x-1"
                            title="Google Shopping"
                          >
                            <span>Google</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
