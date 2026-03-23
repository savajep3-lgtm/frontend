import React, { useState, useEffect } from 'react';
import { 
  LogOut, Save, Bot, MessageSquare, Terminal, AlertCircle, 
  CheckCircle2, ChevronDown, Cpu, LayoutDashboard, Settings, 
  Activity, Key, Search, Bell, Plus, Edit2, X, Check, Lock, Unlock
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const MODEL_SUGGESTIONS = {
  openai: 'gpt-4o-mini',
  chatgpt: 'gpt-4o-mini',
  groq: 'llama-3.3-70b-versatile',
  gemini: 'gemini-1.5-flash',
  claude: 'claude-3-5-sonnet-20241022',
};

const getDefaultModelForProvider = (providerName = '') => {
  const key = providerName.toString().trim().toLowerCase();
  return MODEL_SUGGESTIONS[key] || '';
};

const Dashboard = () => {
  const [prompt, setPrompt] = useState('');
  const [proveedor, setProveedor] = useState('OpenAI');
  const [modelo, setModelo] = useState('');
  const [apiKeys, setApiKeys] = useState({ OpenAI: '', Gemini: '', Groq: '', Claude: '' });
  const [proveedoresList, setProveedoresList] = useState(['OpenAI', 'Gemini', 'Groq', 'Claude']);
  const [nuevoProveedor, setNuevoProveedor] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);
  const [editProviderName, setEditProviderName] = useState('');
  const [unlockedKeys, setUnlockedKeys] = useState({});
  const [editingApiKeys, setEditingApiKeys] = useState({}); // Nuevo estado para controlar qué API Keys están siendo editadas
  const [promptHistory, setPromptHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingApiKey, setSavingApiKey] = useState({});
  const [toast, setToast] = useState({ show: false, type: '', text: '' });
  const [activeTab, setActiveTab] = useState('ia-config'); // Para el sidebar
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const navigate = useNavigate();

  const token = localStorage.getItem('token');
  const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { Authorization: `Bearer ${token}` }
  });

  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const response = await api.get('/config');
        setPrompt(response.data.prompt || '');
        setProveedor(response.data.proveedor || 'OpenAI');
        setModelo(response.data.modelo || '');
        setApiKeys(response.data.apiKeys || { OpenAI: '', Gemini: '', Groq: '', Claude: '' });
        setProveedoresList(response.data.proveedoresList || ['OpenAI', 'Gemini', 'Groq', 'Claude']);
        setPromptHistory(response.data.promptHistory || []);
      } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
          handleLogout();
        } else {
          showToast('error', 'No se pudo cargar la configuración actual');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchConfig();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const showToast = (type, text) => {
    setToast({ show: true, type, text });
    setTimeout(() => setToast({ show: false, type: '', text: '' }), 4000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await api.post('/config', { prompt, proveedor, modelo, apiKeys, proveedoresList });
      if (response.data.config?.promptHistory) {
        setPromptHistory(response.data.config.promptHistory);
      }
      showToast('success', 'Configuración sincronizada con éxito.');
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout();
      } else {
        showToast('error', 'Error de sincronización. Intenta nuevamente.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleProveedorChange = (nextProveedor) => {
    const prevDefault = getDefaultModelForProvider(proveedor);
    const nextDefault = getDefaultModelForProvider(nextProveedor);
    const currentModel = (modelo || '').trim();

    setProveedor(nextProveedor);

    if (!nextDefault) return;

    if (!currentModel || currentModel === prevDefault) {
      setModelo(nextDefault);
    }
  };

  const handleSaveApiKey = async (prov) => {
    setSavingApiKey((prev) => ({ ...prev, [prov]: true }));
    try {
      const response = await api.post('/config', { prompt, proveedor, modelo, apiKeys, proveedoresList });
      if (response.data.config) {
        const cfg = response.data.config;
        setPrompt(cfg.prompt || '');
        setProveedor(cfg.proveedor || 'OpenAI');
        setModelo(cfg.modelo || '');
        setApiKeys(cfg.apiKeys || {});
        setProveedoresList(cfg.proveedoresList || proveedoresList);
        if (cfg.promptHistory) setPromptHistory(cfg.promptHistory);
      }

      setEditingApiKeys((prev) => ({ ...prev, [prov]: false }));
      setUnlockedKeys((prev) => ({ ...prev, [prov]: false }));
      showToast('success', `API Key de ${prov} guardada correctamente.`);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        handleLogout();
      } else {
        showToast('error', `No se pudo guardar la API Key de ${prov}.`);
      }
    } finally {
      setSavingApiKey((prev) => ({ ...prev, [prov]: false }));
    }
  };

  const handleEditProviderSave = (oldName) => {
    const newName = editProviderName.trim();
    if (!newName || newName === oldName || proveedoresList.includes(newName)) {
      setEditingProvider(null);
      return;
    }
    
    setProveedoresList(proveedoresList.map(p => p === oldName ? newName : p));
    
    const newApiKeys = { ...apiKeys };
    newApiKeys[newName] = newApiKeys[oldName] || '';
    delete newApiKeys[oldName];
    setApiKeys(newApiKeys);

    if (proveedor === oldName) {
      setProveedor(newName);
    }

    setEditingProvider(null);
    showToast('success', 'Nombre del proveedor actualizado.');
  };

  // Pantalla de carga inicial
  if (loading) {
    return (
      <div className="h-screen w-full bg-[#0B0F19] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-[100px]"></div>
        <div className="relative z-10 flex flex-col items-center">
          <div className="w-16 h-16 border-4 border-slate-800 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
          <div className="text-slate-400 font-medium tracking-wide">Iniciando entorno de trabajo...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#0B0F19] text-slate-200 font-sans overflow-hidden">
      
      {/* Toast Notification (Flotante) */}
      <div className={`fixed top-6 right-6 z-50 transition-all duration-300 transform ${toast.show ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'}`}>
        <div className={`flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border backdrop-blur-md ${
          toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300' : 'bg-red-500/10 border-red-500/20 text-red-300'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="text-sm font-medium">{toast.text}</span>
        </div>
      </div>

      {/* SIDEBAR (Menú Lateral) */}
      <aside className="w-64 border-r border-slate-800/60 bg-[#0f1423] flex-col hidden lg:flex relative z-20">
        <div className="h-16 flex items-center px-6 border-b border-slate-800/60">
          <div className="flex items-center gap-2 text-white">
            <div className="bg-indigo-500/20 p-1.5 rounded-lg border border-indigo-500/30">
              <Bot className="w-5 h-5 text-indigo-400" />
            </div>
            <span className="font-bold text-lg tracking-tight">Teinor</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1 custom-scrollbar">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 px-3">Principal</div>
          
          <button 
            onClick={() => setActiveTab('ia-config')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'ia-config' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/10' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Bot className="w-4 h-4" /> Motor de IA
          </button>

          <button 
            onClick={() => setActiveTab('prompt-history')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'prompt-history' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/10' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Activity className="w-4 h-4" /> Historial de Prompts
          </button>

          <button 
            onClick={() => setActiveTab('api-keys')}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === 'api-keys' ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/10' : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'}`}
          >
            <Key className="w-4 h-4" /> API Keys
          </button>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <main className="flex-1 flex flex-col relative min-w-0 overflow-hidden">
        
        {/* Efectos de fondo sutiles para el área principal */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none"></div>

        {/* Topbar */}
        <header className="h-16 border-b border-slate-800/60 bg-[#0B0F19]/80 backdrop-blur-xl flex items-center justify-between px-6 lg:px-10 z-10 sticky top-0">
          <div className="flex items-center gap-4 flex-1">
            {/* Buscador simulado */}
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input 
                type="text" 
                placeholder="Buscar configuraciones, logs..." 
                className="w-full bg-slate-900/50 border border-slate-800 rounded-full py-2 pl-10 pr-4 text-sm text-slate-300 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 placeholder:text-slate-600 transition-all"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-4 relative">
            <div 
              className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => setShowProfileMenu(!showProfileMenu)}
            >
              <span className="text-sm font-medium text-slate-300">Admin</span>
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
                A
              </div>
            </div>
            
            {/* Menú desplegable de perfil */}
            {showProfileMenu && (
              <div className="absolute top-full mt-2 right-0 w-48 bg-[#121827] border border-slate-800 rounded-xl shadow-2xl py-2 z-50 animate-fade-in">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" /> Cerrar Sesión
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Área scrolleable de la página */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10 custom-scrollbar relative z-10">
          
          <div className="max-w-6xl mx-auto space-y-6">
            
            {/* Cabecera de la página */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h1 className="text-2xl font-bold text-white tracking-tight">
                  {activeTab === 'ia-config' && 'Motor de IA'}
                  {activeTab === 'api-keys' && 'Configuración del Motor'}
                  {activeTab === 'prompt-history' && 'Historial de Prompts'}
                </h1>
                <p className="text-slate-400 text-sm mt-1">
                  {activeTab === 'ia-config' && 'Escribe y ajusta tu prompt y modelo para n8n.'}
                  {activeTab === 'api-keys' && 'Ajusta los parámetros y el comportamiento de la IA para tus flujos de n8n.'}
                  {activeTab === 'prompt-history' && 'Recupera y reutiliza prompts anteriores.'}
                </p>
              </div>
              {activeTab !== 'prompt-history' && (
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-500/10 ${
                    saving 
                      ? 'bg-indigo-500/50 cursor-not-allowed' 
                      : 'bg-indigo-600 hover:bg-indigo-500 hover:shadow-indigo-500/25 hover:-translate-y-0.5'
                  }`}
                >
                  <Save className={`w-4 h-4 ${saving ? 'animate-bounce' : ''}`} />
                  {saving ? 'Guardando...' : 'Guardar Cambios'}
                </button>
              )}
            </div>

            {/* Sistema de Grid para el contenido */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* VISTA: MOTOR DE IA */}
              {activeTab === 'ia-config' && (
                <>
                  <div className="xl:col-span-2 space-y-6">
                    {/* Editor Principal */}
                    <div className="bg-[#121827] border border-slate-800/80 rounded-2xl shadow-xl overflow-hidden flex flex-col h-[500px]">
                      <div className="flex-1 relative flex">
                        <textarea
                          value={prompt}
                          onChange={(e) => setPrompt(e.target.value)}
                          placeholder="Escribe las instrucciones para la IA aquí..."
                          className="flex-1 w-full bg-transparent p-5 text-slate-300 focus:outline-none resize-none font-mono text-sm leading-relaxed custom-scrollbar placeholder:text-slate-700"
                        />
                      </div>
                      
                      <div className="bg-[#0f1423] border-t border-slate-800 px-4 py-3 flex items-center justify-between text-xs text-slate-500 font-mono">
                        <span>Caracteres: {prompt.length}</span>
                        {prompt !== '' && <span>Modificado</span>}
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-6 xl:col-span-1">
                    {/* Tarjeta de Selección de Modelo */}
                    <div className="bg-[#121827] border border-slate-800/80 rounded-2xl p-6 shadow-xl">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                        <Cpu className="w-4 h-4 text-indigo-400" />
                        Modelo de Inteligencia Artificial
                      </h3>
                      
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-xs font-medium text-slate-400">Proveedor</label>
                            <button 
                              onClick={() => setShowAddModal(true)} 
                              className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 hover:text-indigo-300 px-2 py-1 rounded-md flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Añadir
                            </button>
                          </div>
                          <div className="relative">
                            <select
                              value={proveedor}
                              onChange={(e) => handleProveedorChange(e.target.value)}
                              className="w-full bg-[#0a0d14] border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer transition-colors"
                            >
                              {proveedoresList.map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-2">Modelo exacto</label>
                          <input
                            type="text"
                            value={modelo}
                            onChange={(e) => setModelo(e.target.value)}
                            placeholder="Ej. gpt-4o, gemini-1.5-pro"
                            className="w-full bg-[#0a0d14] border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors placeholder:text-slate-600"
                          />
                        </div>
                      </div>
                      
                      <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                        Selecciona el proveedor y escribe la versión exacta del modelo que deseas utilizar en n8n.
                      </p>
                    </div>
                  </div>
                </>
              )}

              {/* VISTA: API KEYS */}
              {activeTab === 'api-keys' && (
                <div className="xl:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-6">
                    {/* Tarjeta de Selección de Modelo */}
                    <div className="bg-[#121827] border border-slate-800/80 rounded-2xl p-6 shadow-xl">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                        <Cpu className="w-4 h-4 text-indigo-400" />
                        Modelo de Inteligencia Artificial
                      </h3>
                      
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <label className="block text-xs font-medium text-slate-400">Proveedor</label>
                            <button 
                              onClick={() => setShowAddModal(true)} 
                              className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 hover:bg-indigo-500/20 hover:text-indigo-300 px-2 py-1 rounded-md flex items-center gap-1 transition-all cursor-pointer"
                            >
                              <Plus className="w-3 h-3" /> Añadir
                            </button>
                          </div>
                          <div className="relative">
                            <select
                              value={proveedor}
                              onChange={(e) => handleProveedorChange(e.target.value)}
                              className="w-full bg-[#0a0d14] border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none cursor-pointer transition-colors"
                            >
                              {proveedoresList.map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-400 mb-2">Modelo exacto</label>
                          <input
                            type="text"
                            value={modelo}
                            onChange={(e) => setModelo(e.target.value)}
                            placeholder="Ej. gpt-4o, gemini-1.5-pro"
                            className="w-full bg-[#0a0d14] border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition-colors placeholder:text-slate-600"
                          />
                        </div>
                      </div>
                      
                      <p className="text-xs text-slate-500 mt-4 leading-relaxed">
                        Asegúrate de tener las credenciales configuradas para el proveedor seleccionado en la sección de API Keys.
                      </p>
                    </div>

                    {/* Tarjeta de API Key */}
                    <div className="bg-[#121827] border border-slate-800/80 rounded-2xl p-6 shadow-xl animate-fade-in">
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
                        <Key className="w-4 h-4 text-emerald-400" />
                        Configuración de API Keys
                      </h3>
                      
                      <div className="space-y-6">
                        {proveedoresList.map((prov) => {
                          const isConfigured = Boolean(apiKeys[prov] && apiKeys[prov].trim() !== '');
                          // Está desbloqueado si: no está configurado, o si se desbloqueó explícitamente, o si se está editando
                          const isUnlocked = !isConfigured || unlockedKeys[prov] || editingApiKeys[prov];
                          const isEditing = editingApiKeys[prov];
                          
                          return (
                            <div key={prov} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  {editingProvider === prov ? (
                                    <div className="flex items-center gap-2">
                                      <input 
                                        value={editProviderName} 
                                        onChange={(e) => setEditProviderName(e.target.value)}
                                        className="bg-[#0a0d14] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 w-32"
                                        autoFocus
                                        onKeyDown={(e) => e.key === 'Enter' && handleEditProviderSave(prov)}
                                        onBlur={() => handleEditProviderSave(prov)}
                                      />
                                    </div>
                                  ) : (
                                    <label className="block text-xs font-medium text-slate-300">
                                      Clave de API para {prov}
                                    </label>
                                  )}
                                </div>
                                <div className="flex items-center gap-3">
                                  {editingProvider !== prov && (
                                    <button 
                                      onClick={() => { setEditingProvider(prov); setEditProviderName(prov); }}
                                      className="text-[10px] bg-slate-800/50 text-slate-400 border border-slate-700/50 hover:bg-indigo-500/10 hover:text-indigo-400 hover:border-indigo-500/20 px-2 py-1 rounded-md flex items-center gap-1 transition-all"
                                      title="Editar nombre"
                                    >
                                      <Edit2 className="w-3 h-3" /> Editar
                                    </button>
                                  )}
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${isConfigured ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
                                    {isConfigured ? 'Configurada' : 'Falta configurar'}
                                  </span>
                                </div>
                              </div>
                              <div className="flex gap-2 relative">
                                <input
                                  type="password"
                                  value={apiKeys[prov] || ''}
                                  onChange={(e) => {
                                    setApiKeys({...apiKeys, [prov]: e.target.value});
                                    if (!editingApiKeys[prov]) {
                                      setEditingApiKeys({...editingApiKeys, [prov]: true});
                                    }
                                  }}
                                  placeholder="sk-..."
                                  disabled={!isUnlocked}
                                  className={`flex-1 bg-[#0a0d14] border rounded-xl px-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500 transition-colors placeholder:text-slate-600 font-mono ${isEditing || !isConfigured ? 'pr-24' : 'pr-10'} ${
                                    !isUnlocked ? 'border-slate-800/50 text-slate-500 cursor-not-allowed opacity-70' : 'border-slate-700 hover:border-slate-600'
                                  }`}
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
                                  {(isEditing || !isConfigured) ? (
                                    <button
                                      onClick={() => handleSaveApiKey(prov)}
                                      disabled={savingApiKey[prov]}
                                      className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 hover:text-emerald-300 px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                                    >
                                      {savingApiKey[prov] ? 'Guardando...' : 'Guardar'}
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setUnlockedKeys({...unlockedKeys, [prov]: true});
                                        setEditingApiKeys({...editingApiKeys, [prov]: true});
                                      }}
                                      className="p-1.5 text-slate-500 hover:bg-slate-800 rounded-md hover:text-indigo-400 transition-colors group"
                                      title="Desbloquear para editar"
                                    >
                                      <Lock className="w-4 h-4 text-emerald-500/70 group-hover:hidden" />
                                      <Unlock className="w-4 h-4 text-amber-400 hidden group-hover:block" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}

                        <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-800/50 mt-4">
                          Las claves configuradas se enviarán a n8n según el proveedor que hayas seleccionado en el Motor de IA.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    {/* Tarjeta de Integración (Terminal Box) */}
                    <div className="bg-[#121827] border border-slate-800/80 rounded-2xl overflow-hidden shadow-xl h-full">
                      <div className="bg-[#0f1423] border-b border-slate-800 px-5 py-3 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-emerald-400" />
                        <span className="text-xs font-semibold text-slate-300">Conexión con n8n</span>
                      </div>
                      <div className="p-6 text-sm">
                        <p className="text-slate-400 mb-6 leading-relaxed">
                          Utiliza un nodo <span className="text-white">HTTP Request</span> con los siguientes parámetros:
                        </p>
                        
                        <div className="space-y-4 font-mono text-xs">
                          <div className="flex items-center justify-between bg-[#0a0d14] p-4 rounded-xl border border-slate-800/50">
                            <span className="text-slate-500">Method</span>
                            <span className="text-emerald-400 font-bold">GET</span>
                          </div>
                          <div className="flex flex-col gap-2 bg-[#0a0d14] p-4 rounded-xl border border-slate-800/50">
                            <span className="text-slate-500">URL Endpoint</span>
                            <span className="text-indigo-300 break-all text-sm">http://localhost:3001/api/config</span>
                          </div>
                          <div className="flex flex-col gap-2 bg-[#0a0d14] p-4 rounded-xl border border-slate-800/50">
                            <span className="text-slate-500 mb-1">Variables para usar en n8n</span>
                            <span className="text-amber-200/80 text-sm">{`{{ $json.prompt }}`}</span>
                            <span className="text-amber-200/80 text-sm">{`{{ $json.proveedor }}`}</span>
                            <span className="text-amber-200/80 text-sm">{`{{ $json.modelo }}`}</span>
                            <span className="text-amber-200/80 text-sm">{`{{ $json.apiKey }}`}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* VISTA: HISTORIAL DE PROMPTS */}
              {activeTab === 'prompt-history' && (
                <div className="xl:col-span-3">
                  <div className="bg-[#121827] border border-slate-800/80 rounded-2xl shadow-xl overflow-hidden">
                    <div className="p-6 border-b border-slate-800/80">
                      <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                        <Activity className="w-5 h-5 text-indigo-400" />
                        Historial de Prompts Guardados
                      </h3>
                    </div>
                    <div className="divide-y divide-slate-800/50">
                      {promptHistory.length === 0 ? (
                        <div className="p-8 text-center text-slate-500">
                          No hay prompts en el historial todavía.
                        </div>
                      ) : (
                        promptHistory.map((item, index) => (
                          <div key={index} className="p-6 hover:bg-slate-800/20 transition-colors flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-slate-300 line-clamp-2 font-mono bg-[#0a0d14] p-3 rounded-lg border border-slate-800/50">
                                {item.prompt}
                              </p>
                              <div className="text-xs text-slate-500 mt-2">
                                Guardado el: {new Date(item.date).toLocaleString()}
                              </div>
                            </div>
                            <button
                              onClick={() => {
                                setPrompt(item.prompt);
                                setActiveTab('ia-config');
                                showToast('success', 'Prompt restaurado. Recuerda guardar los cambios.');
                              }}
                              className="whitespace-nowrap px-4 py-2 bg-indigo-600/10 text-indigo-400 border border-indigo-500/20 rounded-xl hover:bg-indigo-600/20 transition-colors text-sm font-medium"
                            >
                              Usar este prompt
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      </main>

      {/* Modal Añadir Proveedor */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121827] border border-slate-800 rounded-2xl p-6 w-full max-w-md shadow-2xl animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-white">Añadir nuevo proveedor</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-500 hover:text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={nuevoProveedor}
              onChange={(e) => setNuevoProveedor(e.target.value)}
              placeholder="Ej. DeepSeek, Mistral..."
              className="w-full bg-[#0a0d14] border border-slate-700 hover:border-slate-600 rounded-xl px-4 py-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 mb-6"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (nuevoProveedor.trim() && !proveedoresList.includes(nuevoProveedor.trim())) {
                    setProveedoresList([...proveedoresList, nuevoProveedor.trim()]);
                    if (activeTab !== 'api-keys') handleProveedorChange(nuevoProveedor.trim());
                    setNuevoProveedor('');
                    setShowAddModal(false);
                    showToast('success', `Proveedor añadido.`);
                  }
                }
              }}
            />
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowAddModal(false)} className="px-4 py-2 text-slate-400 hover:text-white text-sm font-medium transition-colors">
                Cancelar
              </button>
              <button
                onClick={() => {
                    if (nuevoProveedor.trim() && !proveedoresList.includes(nuevoProveedor.trim())) {
                      setProveedoresList([...proveedoresList, nuevoProveedor.trim()]);
                      if (activeTab !== 'api-keys') handleProveedorChange(nuevoProveedor.trim());
                      setNuevoProveedor('');
                      setShowAddModal(false);
                      showToast('success', `Proveedor añadido.`);
                  }
                }}
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 text-sm font-medium transition-all"
              >
                Añadir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Estilos globales para barras de desplazamiento personalizadas */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background-color: #334155;
          border-radius: 20px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background-color: #475569;
        }
      `}} />
    </div>
  );
};

export default Dashboard;
