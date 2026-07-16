import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Calculator, Plus, ShoppingBag, ShieldCheck,
  Truck, Clock, Percent, CheckCircle
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SelectedMaterial {
  id: string;
  name: string;
  price_unit: number;
  qty_used: number;
  subtotal: number;
  category: string;
}

export default function CalculatorView() {
  const { token } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [procedures, setProcedures] = useState<any[]>([]);
  const [materials, setMaterials] = useState<any[]>([]);

  // Selection states
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedProcedureId, setSelectedProcedureId] = useState('');
  const [curativeType, setCurativeType] = useState('Padrão');
  const [protocol, setProtocol] = useState('Limpeza e Cobertura Simples');
  const [frequency, setFrequency] = useState('1');
  const [professional, setProfessional] = useState('Luiz Henrique de Lima Leal (RT)');

  const [selectedMaterials, setSelectedMaterials] = useState<SelectedMaterial[]>([]);

  // Manual material select dropdown values
  const [materialToAdd, setMaterialToAdd] = useState('');
  const [materialToAddQty, setMaterialToAddQty] = useState(1);

  // Financial parameters
  const [percentReinvest, setPercentReinvest] = useState(0.40);
  const [percentProfit, setPercentProfit] = useState(0.40);
  const [percentExpenses, setPercentExpenses] = useState(0.20);

  // Additional parameters
  const [displacementCost, setDisplacementCost] = useState(30);
  const [procedureTime, setProcedureTime] = useState(60);
  const [depreciation, setDepreciation] = useState(5.50);
  const [taxes, setTaxes] = useState(6.0);

  const [loading, setLoading] = useState(true);

  const fetchCalculatorData = async () => {
    try {
      const authHeader = { Authorization: `Bearer ${token}` };
      const [resPat, resProc, resMat, resParams] = await Promise.all([
        fetch('http://localhost:5001/api/patients', { headers: authHeader }),
        fetch('http://localhost:5001/api/procedures', { headers: authHeader }),
        fetch('http://localhost:5001/api/materials', { headers: authHeader }),
        fetch('http://localhost:5001/api/parameters', { headers: authHeader }),
      ]);

      if (resPat.ok && resProc.ok && resMat.ok && resParams.ok) {
        setPatients(await resPat.json());
        setProcedures(await resProc.json());
        setMaterials(await resMat.json());

        const params = await resParams.json();
        const re = params.find((p: any) => p.key === 'percent_reinvestimento');
        const pr = params.find((p: any) => p.key === 'percent_lucro');
        const ex = params.find((p: any) => p.key === 'percent_despesas');
        if (re) setPercentReinvest(parseFloat(re.value));
        if (pr) setPercentProfit(parseFloat(pr.value));
        if (ex) setPercentExpenses(parseFloat(ex.value));
      }
    } catch (err) {
      console.error('Failed to load calculator options', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalculatorData();
  }, [token]);

  const handleProcedureChange = (id: string) => {
    setSelectedProcedureId(id);
    const proc = procedures.find(p => p.id === id);
    if (proc && proc.materials) {
      const formatted = proc.materials.map((pm: any) => ({
        id: pm.id || pm.material_id,
        name: pm.name,
        price_unit: pm.price_unit,
        qty_used: pm.quantity,
        subtotal: pm.quantity * pm.price_unit,
        category: pm.category || '',
      }));
      setSelectedMaterials(formatted);
      if (proc.avg_time) {
        setProcedureTime(proc.avg_time);
      }
    }
  };

  const handleAddMaterial = () => {
    if (!materialToAdd) return;
    const mat = materials.find(m => m.id === materialToAdd);
    if (!mat) return;

    const existingIdx = selectedMaterials.findIndex(sm => sm.id === materialToAdd);
    if (existingIdx > -1) {
      const updated = [...selectedMaterials];
      updated[existingIdx].qty_used += materialToAddQty;
      updated[existingIdx].subtotal = updated[existingIdx].qty_used * updated[existingIdx].price_unit;
      setSelectedMaterials(updated);
    } else {
      setSelectedMaterials([...selectedMaterials, {
        id: mat.id,
        name: mat.name,
        price_unit: mat.price_unit,
        qty_used: materialToAddQty,
        subtotal: materialToAddQty * mat.price_unit,
        category: mat.category,
      }]);
    }
    setMaterialToAdd('');
    setMaterialToAddQty(1);
  };

  const handleRemoveMaterial = (id: string) => {
    setSelectedMaterials(selectedMaterials.filter(sm => sm.id !== id));
  };

  const materialCost = selectedMaterials.reduce((sum, item) => sum + item.subtotal, 0);
  const suggestedPriceUnit = percentReinvest > 0 ? (materialCost / percentReinvest) : materialCost;
  const computedProfit = percentReinvest > 0 ? (materialCost / percentReinvest * percentProfit) : 0;
  const suggestedPriceTotal = suggestedPriceUnit;

  const finalPriceMinimum = suggestedPriceTotal + displacementCost + depreciation;
  const finalPriceIdeal = finalPriceMinimum * 1.25 + (procedureTime * 0.5);
  const finalPricePremium = finalPriceIdeal * 1.40;

  const handleRegisterReceipt = async () => {
    if (!selectedPatientId) {
      alert('Selecione um paciente para registrar o faturamento.');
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
          type: 'Receita',
          category: 'Atendimento',
          amount: finalPriceIdeal,
          description: `Procedimento de enfermagem: ${curativeType}. Protocolo: ${protocol}. Paciente ID: ${selectedPatientId}.`,
          patient_id: selectedPatientId,
        }),
      });

      if (res.ok) {
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        alert('Atendimento faturado e registrado com sucesso no Fluxo de Caixa!');
      } else {
        alert('Falha ao salvar receita.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-teal-600 font-bold">Carregando parâmetros de cálculo...</div>;
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white flex items-center space-x-2">
            <Calculator className="h-7 w-7 text-teal-600" />
            <span>Calculadora Inteligente de Atendimento</span>
          </h2>
          <p className="text-sm text-slate-500 mt-1">Simule custos e precificação em tempo real mantendo 100% dos relacionamentos da planilha.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* INPUT PARAMETERS CARD */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm lg:col-span-2 space-y-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white border-b pb-3">Parâmetros do Atendimento</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Paciente</label>
              <select
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              >
                <option value="">Selecione o paciente...</option>
                {patients.map(p => (
                  <option key={p.id} value={p.id}>{p.name} - CPF: {p.cpf || 'Não cadastrado'}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Modelo de Procedimento (Pré-definido)</label>
              <select
                value={selectedProcedureId}
                onChange={(e) => handleProcedureChange(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              >
                <option value="">Carregar receita padrão...</option>
                {procedures.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Tipo de Curativo</label>
              <input
                type="text"
                value={curativeType}
                onChange={(e) => setCurativeType(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="Ex: Padrão, Hidrocolóide, Espuma de Prata"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Protocolo Clínico</label>
              <input
                type="text"
                value={protocol}
                onChange={(e) => setProtocol(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                placeholder="Ex: PHMB + Hidrogel"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Frequência Semanal</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              >
                <option value="1">1 vez por semana</option>
                <option value="2">2 vezes por semana</option>
                <option value="3">3 vezes por semana</option>
                <option value="7">Diário (7x/semana)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300">Profissional Técnico</label>
              <input
                type="text"
                value={professional}
                onChange={(e) => setProfessional(e.target.value)}
                className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
              />
            </div>
          </div>

          {/* ADD MATERIAL DYNAMICALLY */}
          <div className="border-t pt-6 space-y-4">
            <h4 className="text-md font-bold text-slate-800 dark:text-slate-200">Adicionar Materiais na Receita de Uso</h4>
            <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
              <div className="flex-1">
                <select
                  value={materialToAdd}
                  onChange={(e) => setMaterialToAdd(e.target.value)}
                  className="block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                >
                  <option value="">Selecione um material hospitalar...</option>
                  {materials.map(m => (
                    <option key={m.id} value={m.id}>{m.name} - Unitário: R$ {m.price_unit.toFixed(2)}</option>
                  ))}
                </select>
              </div>
              <div className="w-24">
                <input
                  type="number"
                  min="1"
                  value={materialToAddQty}
                  onChange={(e) => setMaterialToAddQty(parseInt(e.target.value) || 1)}
                  className="block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm"
                  placeholder="Qtd"
                />
              </div>
              <button
                type="button"
                onClick={handleAddMaterial}
                className="bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs px-4 py-2.5 rounded-lg flex items-center space-x-1"
              >
                <Plus className="h-4 w-4" />
                <span>Incluir</span>
              </button>
            </div>

            {/* List of included materials */}
            <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-slate-700">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-700 text-slate-700 dark:text-slate-300 uppercase font-black">
                  <tr>
                    <th className="p-3">Categoria</th>
                    <th className="p-3">Material</th>
                    <th className="p-3 text-right">Preço Unit.</th>
                    <th className="p-3 text-center">Qtd</th>
                    <th className="p-3 text-right">Subtotal</th>
                    <th className="p-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {selectedMaterials.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-400">Nenhum material adicionado a este atendimento ainda.</td>
                    </tr>
                  ) : (
                    selectedMaterials.map((sm) => (
                      <tr key={sm.id} className="hover:bg-slate-50 dark:hover:bg-slate-700">
                        <td className="p-3 text-slate-500">{sm.category}</td>
                        <td className="p-3 font-bold text-slate-900 dark:text-white">{sm.name}</td>
                        <td className="p-3 text-right">R$ {sm.price_unit.toFixed(2)}</td>
                        <td className="p-3 text-center">{sm.qty_used}</td>
                        <td className="p-3 text-right font-bold text-teal-600">R$ {sm.subtotal.toFixed(2)}</td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveMaterial(sm.id)}
                            className="text-red-500 hover:underline font-semibold"
                          >
                            Remover
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* DYNAMIC ADDITIONAL COST CALCULATIONS */}
          <div className="border-t pt-6">
            <h4 className="text-md font-bold text-slate-800 dark:text-slate-200 mb-4">Custos Extras e Fatores Operacionais</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Deslocamento (R$)</label>
                <input
                  type="number"
                  value={displacementCost}
                  onChange={(e) => setDisplacementCost(parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Tempo Médio (min)</label>
                <input
                  type="number"
                  value={procedureTime}
                  onChange={(e) => setProcedureTime(parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Depreciação Inox (R$)</label>
                <input
                  type="number"
                  value={depreciation}
                  onChange={(e) => setDepreciation(parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase">Tributos / Imposto (%)</label>
                <input
                  type="number"
                  value={taxes}
                  onChange={(e) => setTaxes(parseFloat(e.target.value) || 0)}
                  className="mt-1 block w-full border border-slate-300 rounded-lg p-2 bg-slate-50 dark:bg-slate-700 focus:outline-none text-sm font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* PRICING ENGINE SIDE PANEL */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl shadow-xl flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center space-x-2 border-b border-slate-700 pb-4 mb-4">
              <Calculator className="h-6 w-6 text-emerald-400" />
              <h3 className="text-lg font-black tracking-tight">Análise de Custos & Precificação</h3>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold flex items-center space-x-1">
                  <ShoppingBag className="h-4 w-4" />
                  <span>Custo total materiais</span>
                </span>
                <span className="font-bold text-teal-300">R$ {materialCost.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold flex items-center space-x-1">
                  <Truck className="h-4 w-4" />
                  <span>Deslocamento / Logística</span>
                </span>
                <span className="font-bold">R$ {displacementCost.toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold flex items-center space-x-1">
                  <Clock className="h-4 w-4" />
                  <span>Valorização tempo</span>
                </span>
                <span className="font-bold">R$ {(procedureTime * 0.5).toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold flex items-center space-x-1">
                  <Percent className="h-4 w-4" />
                  <span>Tributos Simples ({taxes}%)</span>
                </span>
                <span className="font-bold text-amber-300">R$ {(suggestedPriceTotal * taxes / 100).toFixed(2)}</span>
              </div>

              <div className="flex justify-between items-center text-sm border-b border-slate-800 pb-2">
                <span className="text-slate-400 font-semibold">Margem de Lucro desejada</span>
                <span className="font-bold text-emerald-400">R$ {computedProfit.toFixed(2)}</span>
              </div>
            </div>

            <div className="mt-8 space-y-4 border-t border-slate-700 pt-6">
              {/* SUGGESTED PRICES MATRICES */}
              <div className="p-3 bg-slate-800 rounded-xl border border-slate-700">
                <p className="text-xs text-slate-400 uppercase font-black">Preço Sugerido Mínimo</p>
                <p className="text-2xl font-black mt-1 text-slate-100">R$ {finalPriceMinimum.toFixed(2)}</p>
              </div>

              <div className="p-4 bg-teal-950 rounded-xl border border-teal-800">
                <p className="text-xs text-teal-400 uppercase font-black flex items-center space-x-1">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Preço Sugerido Ideal</span>
                </p>
                <p className="text-3xl font-black mt-1 text-emerald-300">R$ {finalPriceIdeal.toFixed(2)}</p>
                <span className="text-[10px] text-teal-300">Mais recomendado para alta lucratividade</span>
              </div>

              <div className="p-3 bg-indigo-950 rounded-xl border border-indigo-900">
                <p className="text-xs text-indigo-400 uppercase font-black">Preço Sugerido Premium</p>
                <p className="text-2xl font-black mt-1 text-indigo-200">R$ {finalPricePremium.toFixed(2)}</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRegisterReceipt}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-slate-900 font-bold py-3 px-4 rounded-xl shadow-lg flex items-center justify-center space-x-2 transition-all mt-6"
          >
            <CheckCircle className="h-5 w-5" />
            <span>Faturar & Lançar Receita</span>
          </button>
        </div>
      </div>
    </div>
  );
}
