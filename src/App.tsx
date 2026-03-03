import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  AlertTriangle, 
  Calendar, 
  Package, 
  Hash, 
  Filter,
  X,
  ChevronDown,
  CheckCircle2,
  Clock,
  BookOpen,
  ChevronRight,
  User,
  Code,
  Briefcase
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, ProductWithStatus, ExpiryStatus, ProductTemplate } from './types';

const App: React.FC = () => {
  const [view, setView] = useState<'landing' | 'app'>('landing');
  const [products, setProducts] = useState<Product[]>([]);
  const [templates, setTemplates] = useState<ProductTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ExpiryStatus | 'all'>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isTemplateDeleteModalOpen, setIsTemplateDeleteModalOpen] = useState(false);
  const [isDevModalOpen, setIsDevModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<number | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<number | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [templateSearch, setTemplateSearch] = useState('');
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    quantity: 0,
    expiryDate: ''
  });

  // Template Form State
  const [templateFormData, setTemplateFormData] = useState({
    code: '',
    name: ''
  });

  useEffect(() => {
    fetchProducts();
    fetchTemplates();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await fetch('/api/products');
      if (!response.ok) {
        console.error('Server error while fetching products');
        return;
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setProducts(data);
      } else {
        console.error('Expected array of products, got:', data);
        setProducts([]);
      }
    } catch (err) {
      console.error('Greška pri dobavljanju proizvoda:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/templates');
      if (!response.ok) {
        console.error('Server error while fetching templates');
        return;
      }
      const data = await response.json();
      if (Array.isArray(data)) {
        setTemplates(data);
      } else {
        console.error('Expected array of templates, got:', data);
        setTemplates([]);
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
    }
  };

  const handleTemplateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templateFormData)
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Greška pri čuvanju šablona');
      }
      await fetchTemplates();
      setTemplateFormData({ code: '', name: '' });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleTemplateDelete = async () => {
    if (!templateToDelete) return;
    try {
      const response = await fetch(`/api/templates/${templateToDelete}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete template');
      setTemplates(templates.filter(t => t.id !== templateToDelete));
      setIsTemplateDeleteModalOpen(false);
      setTemplateToDelete(null);
    } catch (err) {
      console.error('Error deleting template:', err);
      alert('Greška pri brisanju iz kataloga');
    }
  };

  const confirmTemplateDelete = (id: number) => {
    setTemplateToDelete(id);
    setIsTemplateDeleteModalOpen(true);
  };

  const selectTemplate = (template: ProductTemplate) => {
    setFormData({
      ...formData,
      code: template.code,
      name: template.name
    });
    setShowTemplateDropdown(false);
    setTemplateSearch('');
  };

  const filteredTemplates = useMemo(() => {
    if (!Array.isArray(templates)) return [];
    return templates.filter(t => 
      t.name.toLowerCase().includes(templateSearch.toLowerCase()) || 
      t.code.toLowerCase().includes(templateSearch.toLowerCase())
    );
  }, [templates, templateSearch]);

  const calculateStatus = (expiryDate: string): { daysRemaining: number; status: ExpiryStatus } => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);
    
    const diffTime = expiry.getTime() - today.getTime();
    const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let status: ExpiryStatus = 'green';
    if (daysRemaining < 0) {
      status = 'red';
    } else if (daysRemaining <= 7) {
      status = 'orange';
    }
    
    return { daysRemaining, status };
  };

  const processedProducts = useMemo(() => {
    if (!Array.isArray(products)) return [];
    return products.map(p => {
      const { daysRemaining, status } = calculateStatus(p.expiryDate);
      return { ...p, daysRemaining, status };
    }).filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.code.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [products, searchQuery, statusFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const method = editingProduct ? 'PUT' : 'POST';
    const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';

    try {
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const contentType = response.headers.get("content-type");
      if (!response.ok) {
        let errorMessage = 'Neuspešan unos podataka';
        if (contentType && contentType.indexOf("application/json") !== -1) {
          const data = await response.json();
          errorMessage = data.error || errorMessage;
        } else {
          errorMessage = await response.text() || errorMessage;
        }
        throw new Error(errorMessage);
      }

      await fetchProducts();
      closeModal();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!productToDelete) return;
    
    try {
      await fetch(`/api/products/${productToDelete}`, { method: 'DELETE' });
      setProducts(products.filter(p => p.id !== productToDelete));
      setIsDeleteModalOpen(false);
      setProductToDelete(null);
    } catch (err) {
      console.error('Error deleting product:', err);
    }
  };

  const confirmDelete = (id: number) => {
    setProductToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        code: product.code,
        name: product.name,
        quantity: product.quantity,
        expiryDate: product.expiryDate
      });
    } else {
      setEditingProduct(null);
      setFormData({
        code: '',
        name: '',
        quantity: 0,
        expiryDate: ''
      });
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
    setError(null);
  };

  const getStatusLabel = (days: number) => {
    if (days < 0) return `Istekao pre ${Math.abs(days)} dana`;
    if (days === 0) return 'Ističe danas';
    return `${days} dana`;
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  };

  const getStatusColor = (status: ExpiryStatus) => {
    switch (status) {
      case 'green': return 'status-green';
      case 'orange': return 'status-orange';
      case 'red': return 'status-red';
    }
  };

  return (
    <div className="min-h-screen">
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div 
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 text-center"
          >
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="max-w-2xl w-full bg-white p-6 md:p-12 rounded-[2rem] md:rounded-[3rem] shadow-xl border border-slate-100"
            >
              <div className="mb-4 md:mb-8 flex justify-center">
                <span className="text-4xl md:text-6xl font-black text-indigo-600 tracking-tighter">PEEP</span>
              </div>
              <h1 className="text-2xl md:text-5xl font-extrabold text-slate-900 mb-2 md:mb-6 tracking-tight leading-tight">
                Dobrodošli na <span className="text-indigo-600">Praćenje rokova</span>
              </h1>
              <p className="text-sm md:text-lg text-slate-600 mb-6 md:mb-10 leading-relaxed">
                Jednostavan i efikasan način da vodite evidenciju o rokovima trajanja vaših proizvoda. 
                Smanjite otpis, organizujte katalog i dobijte jasne statuse o svežini vašeg asortimana u realnom vremenu.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center">
                <button
                  onClick={() => setView('app')}
                  className="inline-flex items-center justify-center gap-2 md:gap-3 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3.5 md:px-10 md:py-5 rounded-xl md:rounded-2xl font-bold text-sm md:text-xl transition-all shadow-lg shadow-indigo-200 active:scale-95 group"
                >
                  Idi u rokovnik
                  <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform md:w-6 md:h-6" />
                </button>
                <button
                  onClick={() => setIsDevModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 md:gap-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-5 py-3.5 md:px-10 md:py-5 rounded-xl md:rounded-2xl font-bold text-sm md:text-xl transition-all shadow-sm active:scale-95"
                >
                  <User size={18} className="md:w-6 md:h-6" />
                  O developeru
                </button>
              </div>
            </motion.div>
            <p className="mt-6 md:mt-8 text-slate-400 text-[10px] md:text-sm font-medium">© 2026 Praćenje rokova • Sva prava zadržana</p>
          </motion.div>
        ) : (
          <motion.div 
            key="app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-screen pb-12"
          >
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div 
                      className="cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => setView('landing')}
                    >
                      <span className="text-2xl font-black text-indigo-600 tracking-tighter">PEEP</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-900">Praćenje rokova</h1>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setIsTemplateModalOpen(true)}
                      className="inline-flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-xl font-medium transition-all shadow-sm active:scale-95"
                    >
                      <BookOpen size={20} />
                      Katalog
                    </button>
                    <button
                      onClick={() => openModal()}
                      className="inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all shadow-sm active:scale-95"
                    >
                      <Plus size={20} />
                      Dodaj Proizvod
                    </button>
                  </div>
                </div>
              </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters & Search */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input
              type="text"
              placeholder="Pretraži po nazivu ili šifri..."
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <select
              className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
            >
              <option value="all">Svi statusi</option>
              <option value="green">🟢 Sigurno (&gt; 7 dana)</option>
              <option value="orange">🟠 Uskoro ističe (&le; 7 dana)</option>
              <option value="red">🔴 Isteklo</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Šifra</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Naziv</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-center">Količina</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Datum Isteka</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Dana do isteka</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Akcije</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {processedProducts.length > 0 ? (
                processedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm text-slate-600">{product.code}</td>
                    <td className="px-6 py-4 font-medium text-slate-900">{product.name}</td>
                    <td className="px-6 py-4 text-center">
                      <span className="bg-slate-100 text-slate-700 px-2 py-1 rounded-md text-sm font-medium">
                        {product.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{formatDate(product.expiryDate)}</td>
                    <td className="px-6 py-4 text-sm font-medium">
                      {getStatusLabel(product.daysRemaining)}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(product.status)}`}>
                        {product.status === 'green' ? 'U roku' : product.status === 'orange' ? 'Uskoro ističe' : 'Isteklo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button 
                          onClick={() => openModal(product)}
                          className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => confirmDelete(product.id)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    Nema pronađenih proizvoda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden space-y-4">
          {processedProducts.length > 0 ? (
            processedProducts.map((product) => (
              <motion.div 
                layout
                key={product.id} 
                className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-mono text-slate-400 block mb-1">#{product.code}</span>
                    <h3 className="text-lg font-bold text-slate-900">{product.name}</h3>
                  </div>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${getStatusColor(product.status)}`}>
                    {product.status === 'green' ? 'U roku' : product.status === 'orange' ? 'Uskoro' : 'Isteklo'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-50">
                  <div className="flex items-center gap-2">
                    <Package size={16} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold">Količina</p>
                      <p className="text-sm font-semibold">{product.quantity}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-slate-400" />
                    <div>
                      <p className="text-[10px] uppercase text-slate-400 font-bold">Ističe</p>
                      <p className="text-sm font-semibold">{formatDate(product.expiryDate)}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <Clock size={16} />
                    {getStatusLabel(product.daysRemaining)}
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => openModal(product)}
                      className="p-3 bg-indigo-50 text-indigo-600 rounded-2xl active:scale-90 transition-transform"
                    >
                      <Edit2 size={20} />
                    </button>
                    <button 
                      onClick={() => confirmDelete(product.id)}
                      className="p-3 bg-rose-50 text-rose-600 rounded-2xl active:scale-90 transition-transform"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))
          ) : (
            <div className="text-center py-12 bg-white rounded-3xl border border-slate-200 text-slate-500">
              Nema pronađenih proizvoda.
            </div>
          )}
        </div>
      </main>
    </motion.div>
  )}
</AnimatePresence>

      {/* Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-2xl font-bold text-slate-900">
                    {editingProduct ? 'Izmeni Proizvod' : 'Novi Proizvod'}
                  </h2>
                  <button 
                    onClick={closeModal}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {error && (
                    <div className="bg-rose-50 border border-rose-100 text-rose-600 p-4 rounded-2xl flex items-center gap-3 text-sm font-medium">
                      <AlertTriangle size={20} />
                      {error}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div className="relative">
                      <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center justify-between">
                        <span className="flex items-center gap-2"><BookOpen size={16} /> Izaberi iz kataloga</span>
                        {templates.length === 0 && <span className="text-[10px] text-slate-400 font-normal">Katalog je prazan</span>}
                      </label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                        <input
                          type="text"
                          className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                          placeholder="Pretraži katalog..."
                          value={templateSearch}
                          onFocus={() => setShowTemplateDropdown(true)}
                          onChange={(e) => setTemplateSearch(e.target.value)}
                        />
                      </div>
                      
                      <AnimatePresence>
                        {showTemplateDropdown && (
                          <>
                            <div className="fixed inset-0 z-10" onClick={() => setShowTemplateDropdown(false)} />
                            <motion.div
                              initial={{ opacity: 0, y: -10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -10 }}
                              className="absolute z-20 w-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto"
                            >
                              {filteredTemplates.length > 0 ? (
                                filteredTemplates.map(t => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => selectTemplate(t)}
                                    className="w-full px-4 py-3 text-left hover:bg-slate-50 flex items-center justify-between group border-b border-slate-50 last:border-0"
                                  >
                                    <div>
                                      <p className="font-bold text-slate-900 text-sm">{t.name}</p>
                                      <p className="text-xs text-slate-500 font-mono">{t.code}</p>
                                    </div>
                                    <ChevronRight size={16} className="text-slate-300 group-hover:text-indigo-500 transition-colors" />
                                  </button>
                                ))
                              ) : (
                                <div className="p-4 text-center text-sm text-slate-500">
                                  Nema rezultata
                                </div>
                              )}
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="h-px bg-slate-100 my-2" />

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                        <Hash size={16} /> Šifra proizvoda
                      </label>
                      <input
                        required
                        type="text"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-mono"
                        placeholder="npr. 123456"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                        <Package size={16} /> Naziv proizvoda
                      </label>
                      <input
                        required
                        type="text"
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        placeholder="npr. Mleko 1L"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">
                          Količina
                        </label>
                        <input
                          required
                          type="number"
                          min="0"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                          value={formData.quantity}
                          onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                          <Calendar size={16} /> Datum isteka
                        </label>
                        <input
                          required
                          type="date"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                          value={formData.expiryDate}
                          onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="flex-1 px-6 py-4 border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-colors"
                    >
                      Otkaži
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-6 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      {editingProduct ? <CheckCircle2 size={20} /> : <Plus size={20} />}
                      {editingProduct ? 'Sačuvaj izmene' : 'Dodaj proizvod'}
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Catalog Modal */}
      <AnimatePresence>
        {isTemplateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTemplateModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                      <BookOpen size={24} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-900">Katalog Proizvoda</h2>
                  </div>
                  <button 
                    onClick={() => setIsTemplateModalOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X size={24} />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  {/* Add Template Form */}
                  <div className="space-y-6">
                    <h3 className="text-lg font-bold text-slate-800">Dodaj u katalog</h3>
                    <form onSubmit={handleTemplateSubmit} className="space-y-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Naziv proizvoda</label>
                        <input
                          required
                          type="text"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500"
                          placeholder="npr. Coca Cola 2L"
                          value={templateFormData.name}
                          onChange={(e) => setTemplateFormData({...templateFormData, name: e.target.value})}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Šifra proizvoda</label>
                        <input
                          required
                          type="text"
                          className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                          placeholder="npr. 5449000000996"
                          value={templateFormData.code}
                          onChange={(e) => setTemplateFormData({...templateFormData, code: e.target.value})}
                        />
                      </div>
                      <button
                        type="submit"
                        className="w-full py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all active:scale-95 flex items-center justify-center gap-2"
                      >
                        <Plus size={20} /> Dodaj u katalog
                      </button>
                    </form>
                  </div>

                  {/* Template List */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-bold text-slate-800">Lista u katalogu ({templates.length})</h3>
                    <div className="bg-slate-50 rounded-3xl border border-slate-200 p-2 max-h-[300px] overflow-y-auto">
                      {templates.length > 0 ? (
                        templates.map(t => (
                          <div key={t.id} className="flex items-center justify-between p-3 hover:bg-white rounded-2xl transition-all group border-b border-slate-100 last:border-0">
                            <div>
                              <p className="font-bold text-slate-900 text-sm">{t.name}</p>
                              <p className="text-xs text-slate-500 font-mono">{t.code}</p>
                            </div>
                            <button
                              onClick={() => confirmTemplateDelete(t.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                              title="Obriši iz kataloga"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="py-12 text-center text-slate-400 text-sm">
                          Katalog je prazan
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="bg-rose-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trash2 className="text-rose-600 w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Potvrda brisanja</h2>
                <p className="text-slate-500 mb-8">
                  Da li ste sigurni da želite da obrišete ovaj proizvod? Ova akcija je nepovratna.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsDeleteModalOpen(false)}
                    className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-colors"
                  >
                    Otkaži
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex-1 px-4 py-3 bg-rose-600 text-white font-bold rounded-2xl hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all active:scale-95"
                  >
                    Obriši
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Template Delete Confirmation Modal */}
      <AnimatePresence>
        {isTemplateDeleteModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTemplateDeleteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 text-center">
                <div className="bg-rose-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trash2 className="text-rose-600 w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">Obriši iz kataloga?</h2>
                <p className="text-slate-500 mb-8">
                  Da li ste sigurni da želite da uklonite ovaj proizvod iz kataloga?
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setIsTemplateDeleteModalOpen(false)}
                    className="flex-1 px-4 py-3 border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-colors"
                  >
                    Otkaži
                  </button>
                  <button
                    onClick={handleTemplateDelete}
                    className="flex-1 px-4 py-3 bg-rose-600 text-white font-bold rounded-2xl hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all active:scale-95"
                  >
                    Obriši
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Developer Modal */}
      <AnimatePresence>
        {isDevModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDevModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-3xl md:rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6 md:p-8">
                <div className="flex items-center justify-between mb-6 md:mb-8">
                  <div className="flex items-center gap-3">
                    <div className="bg-indigo-100 p-2 rounded-lg text-indigo-600">
                      <User size={20} className="md:w-6 md:h-6" />
                    </div>
                    <h2 className="text-xl md:text-2xl font-bold text-slate-900">O developeru</h2>
                  </div>
                  <button 
                    onClick={() => setIsDevModalOpen(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                  >
                    <X size={20} className="md:w-6 md:h-6" />
                  </button>
                </div>

                <div className="space-y-4 md:space-y-6">
                  <div className="flex flex-col items-center text-center mb-4 md:mb-6">
                    <div className="w-16 h-16 md:w-24 md:h-24 bg-slate-100 rounded-full flex items-center justify-center mb-3 md:mb-4 border-4 border-white shadow-md overflow-hidden">
                      <img 
                        src="https://avatars.githubusercontent.com/u/117310934?v=4" 
                        alt="Nemanja Milin" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-slate-900">Nemanja Milin</h3>
                    <p className="text-indigo-600 font-semibold text-sm md:text-base">Web Developer & Engineer for SaaS Systems</p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:gap-4">
                    <div className="bg-slate-50 p-3 md:p-4 rounded-xl md:rounded-2xl flex items-start gap-3 md:gap-4">
                      <div className="bg-white p-2 rounded-lg md:rounded-xl shadow-sm">
                        <Briefcase size={18} className="text-indigo-600 md:w-5 md:h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm md:text-base">4 Godine Iskustva</h4>
                        <p className="text-xs md:text-sm text-slate-500">Specijalizovan za razvoj kompleksnih SaaS sistema i modernih web aplikacija.</p>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 md:p-4 rounded-xl md:rounded-2xl flex items-start gap-3 md:gap-4">
                      <div className="bg-white p-2 rounded-xl shadow-sm">
                        <Code size={18} className="text-indigo-600 md:w-5 md:h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 text-sm md:text-base">Tehnologije</h4>
                        <p className="text-xs md:text-sm text-slate-500">Ekspert u radu sa React, Node.js, TypeScript i arhitekturom skalabilnih sistema.</p>
                      </div>
                    </div>
                  </div>

                  <p className="text-slate-600 text-center italic text-xs md:text-sm">
                    "Fokusiran na kreiranje rešenja koja rešavaju stvarne probleme kroz čist kod i vrhunski dizajn."
                  </p>
                </div>

                <button
                  onClick={() => setIsDevModalOpen(false)}
                  className="w-full mt-6 md:mt-8 py-3 md:py-4 bg-slate-900 text-white font-bold rounded-xl md:rounded-2xl hover:bg-slate-800 transition-all active:scale-95 text-sm md:text-base"
                >
                  Zatvori
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
