import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Users, Plus, Phone, Mail, MapPin, Edit3, Trash2 } from 'lucide-react';

export default function PatientsView() {
  const { token, user } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [observations, setObservations] = useState('');

  const fetchPatients = async () => {
    try {
      const res = await fetch('http://localhost:5001/api/patients', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setPatients(await res.json());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const url = editingId ? `http://localhost:5001/api/patients/${editingId}` : 'http://localhost:5001/api/patients';
    const method = editingId ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name, cpf, phone, email, address, observations }),
      });

      if (res.ok) {
        setIsModalOpen(false);
        resetForm();
        fetchPatients();
        alert('Paciente salvo com sucesso!');
      } else {
        alert('Erro ao salvar paciente.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleEdit = (p: any) => {
    setEditingId(p.id);
    setName(p.name);
    setCpf(p.cpf || '');
    setPhone(p.phone || '');
    setEmail(p.email || '');
    setAddress(p.address || '');
    setObservations(p.observations || '');
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Deseja realmente deletar este paciente?')) return;
    try {
      const res = await fetch(`http://localhost:5001/api/patients/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        fetchPatients();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCpf('');
    setPhone('');
    setEmail('');
    setAddress('');
    setObservations('');
  };

  const canEdit = ['Administrador', 'Enfermeiro', 'Assistente'].includes(user?.role || '');

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando fichas de pacientes...</div>;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <Users className="h-7 w-7 text-teal-600" />
            <span>Controle e Prontuários de Pacientes</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Fichas completas, históricos de lesões e canais de comunicação com pacientes.</p>
        </div>
        {canEdit && (
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs px-4 py-2.5 rounded-lg flex items-center space-x-1"
          >
            <Plus className="h-4 w-4" />
            <span>Adicionar Paciente</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {patients.map((p) => (
          <div key={p.id} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="h-10 w-10 bg-teal-100 text-teal-800 font-bold rounded-full flex items-center justify-center">
                  {p.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{p.name}</h3>
                  <p className="text-[10px] text-slate-400">CPF: {p.cpf || 'Não cadastrado'}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs border-t pt-4">
                <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
                  <Phone className="h-4 w-4 text-slate-400" />
                  <span>{p.phone || 'Sem telefone'}</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
                  <Mail className="h-4 w-4 text-slate-400" />
                  <span>{p.email || 'Sem e-mail'}</span>
                </div>
                <div className="flex items-start space-x-2 text-slate-600 dark:text-slate-300">
                  <MapPin className="h-4 w-4 text-slate-400 mt-0.5" />
                  <span className="line-clamp-2">{p.address || 'Sem endereço cadastrado'}</span>
                </div>
              </div>

              <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg text-[11px] text-slate-500 border">
                <p className="font-bold">Observações de Prontuário:</p>
                <p className="mt-1 line-clamp-3">{p.observations || 'Nenhuma nota registrada.'}</p>
              </div>
            </div>

            {canEdit && (
              <div className="flex space-x-3 border-t pt-4 mt-6">
                <button
                  onClick={() => handleEdit(p)}
                  className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-xs font-semibold rounded-lg text-teal-600 dark:text-teal-400 flex items-center justify-center space-x-1 border"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Editar</span>
                </button>
                <button
                  onClick={() => handleDelete(p.id)}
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

      {/* PATIENT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl shadow-xl w-full max-w-md border dark:border-slate-700">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              {editingId ? 'Editar Cadastro Paciente' : 'Cadastrar Novo Paciente'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Nome Completo</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">CPF</label>
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                  placeholder="000.000.000-00"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Telefone</label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                    placeholder="(24) 99999-9999"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                    placeholder="email@paciente.com"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Endereço Residencial</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2.5 text-sm bg-slate-50 dark:bg-slate-700"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Quadro Clínico / Prontuário</label>
                <textarea
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 text-sm bg-slate-50 dark:bg-slate-700 h-24"
                  placeholder="Histórico clínico do curativo, diabetes, alergias..."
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
