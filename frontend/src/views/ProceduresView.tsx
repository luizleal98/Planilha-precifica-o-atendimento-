import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ClipboardList, Plus, Edit3, Trash2 } from 'lucide-react';

export default function ProceduresView() {
  const { token, user } = useAuth();
  const [procedures, setProcedures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avgTime, setAvgTime] = useState(60);
  const [priceMin, setPriceMin] = useState(0);
  const [priceSuggested, setPriceSuggested] = useState(0);
  const [pricePremium, setPricePremium] = useState(0);
  const [observations, setObservations] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const fetchProcedures = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/procedures', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setProcedures(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProcedures();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingId ? `http://localhost:5001/api/procedures/${editingId}` : 'http://localhost:5001/api/procedures';
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name, description, avg_time: avgTime, price_min: priceMin, price_suggested: priceSuggested, price_premium: pricePremium, observations
        }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        resetForm();
        fetchProcedures();
      } else {
        alert('Erro ao salvar procedimento');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (proc: any) => {
    setEditingId(proc.id);
    setName(proc.name);
    setDescription(proc.description || '');
    setAvgTime(proc.avg_time || 60);
    setPriceMin(proc.price_min || 0);
    setPriceSuggested(proc.price_suggested || 0);
    setPricePremium(proc.price_premium || 0);
    setObservations(proc.observations || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Tem certeza de que deseja deletar este procedimento?')) return;
    try {
      const res = await fetch(`http://localhost:5001/api/procedures/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchProcedures();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setAvgTime(60);
    setPriceMin(0);
    setPriceSuggested(0);
    setPricePremium(0);
    setObservations('');
  };

  const canEdit = ['Administrador', 'Enfermeiro'].includes(user?.role || '');

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando catálogo de procedimentos...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <ClipboardList className="h-7 w-7 text-teal-600" />
            <span>Cadastro de Procedimentos</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Configure procedimentos e receitas para carregamento rápido na calculadora.</p>
        </div>
        {canEdit && (
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg flex items-center space-x-1"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Procedimento</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {procedures.map((proc: any) => (
          <div key={proc.id} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{proc.name}</h3>
              <p className="text-xs text-slate-500 mt-1">{proc.description || 'Sem descrição cadastrada.'}</p>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-4">
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Tempo</p>
                  <p className="text-sm font-semibold">{proc.avg_time || 0} min</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Sugestão</p>
                  <p className="text-sm font-black text-teal-600">R$ {(proc.price_suggested || 0).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase">Materiais</p>
                  <p className="text-sm font-semibold">{(proc.materials || []).length} un</p>
                </div>
              </div>
            </div>

            {canEdit && (
              <div className="flex space-x-3 border-t pt-4 mt-6">
                <button
                  onClick={() => handleEdit(proc)}
                  className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold rounded-lg text-teal-600 dark:text-teal-400 flex items-center justify-center space-x-1 border"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => handleDelete(proc.id)}
                  className="flex-1 py-1.5 px-3 bg-red-50 hover:bg-red-100 text-xs font-semibold rounded-lg text-red-600 flex items-center justify-center space-x-1 border"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Excluir</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* PROCEDURE MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl w-full max-w-lg border dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              {editingId ? 'Editar Procedimento' : 'Novo Procedimento'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Nome</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Descrição</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700 h-20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Tempo Médio (min)</label>
                  <input
                    type="number"
                    value={avgTime}
                    onChange={(e) => setAvgTime(parseInt(e.target.value) || 0)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Preço Mínimo (R$)</label>
                  <input
                    type="number"
                    value={priceMin}
                    onChange={(e) => setPriceMin(parseFloat(e.target.value) || 0)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Preço Sugerido (R$)</label>
                  <input
                    type="number"
                    value={priceSuggested}
                    onChange={(e) => setPriceSuggested(parseFloat(e.target.value) || 0)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Preço Premium (R$)</label>
                  <input
                    type="number"
                    value={pricePremium}
                    onChange={(e) => setPricePremium(parseFloat(e.target.value) || 0)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Observações Clínicas</label>
                <textarea
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700 h-16"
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
