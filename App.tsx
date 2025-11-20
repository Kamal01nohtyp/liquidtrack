import React, { useState, useEffect } from 'react';
import { Issue, IssueStatus, MOCK_PEOPLE, ResponsiblePerson } from './types';
import { NewIssueModal } from './components/NewIssueModal';
import { StatusBadge } from './components/StatusBadge';
import { analyzeIssue } from './services/geminiService';
import { translations, Language } from './translations';
import { Plus, Search, Trash2, BrainCircuit, Calendar, User as UserIcon, Loader2, Sparkles, Globe } from 'lucide-react';

const App: React.FC = () => {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingAnalysis, setLoadingAnalysis] = useState<string | null>(null);
  const [lang, setLang] = useState<Language>('ru'); // Default to Russian

  const t = translations[lang];

  // Initialize
  useEffect(() => {
    const stored = localStorage.getItem('liquidtrack_issues');
    if (stored) {
      setIssues(JSON.parse(stored));
    } else {
      setIssues([
        {
          id: '101',
          title: 'Срочная доставка запчасти',
          description: 'Груз задержан на таможне, требуется спецификация.',
          status: IssueStatus.CUSTOMS,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          responsibleId: '1'
        },
        {
          id: '102',
          title: 'Продление договора логистики',
          description: 'Нужно подписать новый SLA с DHL до пятницы.',
          status: IssueStatus.IN_PROGRESS,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          updatedAt: new Date().toISOString(),
          responsibleId: '2'
        }
      ]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('liquidtrack_issues', JSON.stringify(issues));
  }, [issues]);

  const handleAddIssue = (title: string, description: string, responsibleId: string) => {
    const newIssue: Issue = {
      id: Date.now().toString(),
      title,
      description,
      status: IssueStatus.NEW,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      responsibleId
    };
    setIssues(prev => [newIssue, ...prev]);
  };

  const handleDeleteIssue = (id: string) => {
    if (confirm(t.confirmDelete)) {
      setIssues(prev => prev.filter(i => i.id !== id));
    }
  };

  const handleStatusChange = (id: string, newStatus: IssueStatus) => {
    setIssues(prev => prev.map(i => 
      i.id === id ? { ...i, status: newStatus, updatedAt: new Date().toISOString() } : i
    ));
  };

  const handleResponsibleChange = (id: string, newResponsibleId: string) => {
    setIssues(prev => prev.map(i => 
      i.id === id ? { ...i, responsibleId: newResponsibleId, updatedAt: new Date().toISOString() } : i
    ));
  };

  const handleAiAnalysis = async (issue: Issue) => {
    setLoadingAnalysis(issue.id);
    const advice = await analyzeIssue(issue.title, issue.description, lang);
    setIssues(prev => prev.map(i => 
      i.id === issue.id ? { ...i, aiAnalysis: advice } : i
    ));
    setLoadingAnalysis(null);
  };

  const getResponsiblePerson = (id: string): ResponsiblePerson | undefined => {
    return MOCK_PEOPLE.find(p => p.id === id);
  };

  const toggleLanguage = () => {
    setLang(prev => prev === 'en' ? 'ru' : 'en');
  };

  const filteredIssues = issues.filter(i => 
    i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Header */}
      <header className="sticky top-0 z-40 w-full bg-white/70 backdrop-blur-xl border-b border-white/20 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg shadow-md flex items-center justify-center">
               <span className="text-white font-bold text-sm">L</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-gray-900">{t.appTitle}</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <button
              onClick={toggleLanguage}
              className="flex items-center space-x-1 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium text-gray-600 transition-colors"
            >
              <Globe size={14} />
              <span>{lang.toUpperCase()}</span>
            </button>

            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-sm font-medium shadow-lg shadow-blue-500/20 transition-all transform hover:scale-105"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">{t.newIssue}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0">
          <div className="relative w-full sm:w-96 group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400 group-focus-within:text-blue-500 transition-colors">
              <Search size={18} />
            </div>
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-2.5 border border-gray-200 rounded-2xl leading-5 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all shadow-sm"
            />
          </div>
          <div className="text-sm text-gray-500 font-medium">
            {filteredIssues.length} {t.activeRecords}
          </div>
        </div>

        {/* Issues Grid/Table */}
        <div className="bg-white rounded-[2rem] shadow-xl border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap">
              <thead>
                <tr className="bg-gray-50/50 border-b border-gray-100 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="px-6 py-4">{t.tableHeaders.issue}</th>
                  <th className="px-6 py-4">{t.tableHeaders.status}</th>
                  <th className="px-6 py-4">{t.tableHeaders.date}</th>
                  <th className="px-6 py-4">{t.tableHeaders.responsible}</th>
                  <th className="px-6 py-4 text-right">{t.tableHeaders.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredIssues.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      {t.emptyState}
                    </td>
                  </tr>
                ) : (
                  filteredIssues.map((issue) => {
                    const responsible = getResponsiblePerson(issue.responsibleId);
                    return (
                      <tr key={issue.id} className="hover:bg-gray-50/80 transition-colors duration-150 group">
                        <td className="px-6 py-4">
                          <div className="flex flex-col max-w-md whitespace-normal">
                            <span className="text-sm font-semibold text-gray-900 mb-1">{issue.title}</span>
                            <span className="text-xs text-gray-500 leading-relaxed">{issue.description}</span>
                            
                            {/* AI Analysis Section */}
                            {issue.aiAnalysis && (
                              <div className="mt-2 p-3 bg-gradient-to-r from-purple-50 to-blue-50 rounded-xl border border-purple-100 flex items-start gap-2">
                                <BrainCircuit size={14} className="text-purple-600 mt-0.5 flex-shrink-0" />
                                <span className="text-xs text-purple-800 font-medium">{issue.aiAnalysis}</span>
                              </div>
                            )}
                            
                            {!issue.aiAnalysis && (
                               <button 
                               onClick={() => handleAiAnalysis(issue)}
                               disabled={loadingAnalysis === issue.id}
                               className="mt-2 text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity w-fit"
                             >
                               {loadingAnalysis === issue.id ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                               {t.buttons.aiSuggest}
                             </button>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top pt-5">
                          <StatusBadge status={issue.status} onChange={(s) => handleStatusChange(issue.id, s)} lang={lang} />
                        </td>
                        <td className="px-6 py-4 align-top pt-5">
                          <div className="flex items-center text-xs text-gray-500">
                            <Calendar size={14} className="mr-1.5 text-gray-400" />
                            <span>{new Date(issue.createdAt).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-US')}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top pt-5">
                          <div className="flex items-center group/person relative">
                            {responsible?.avatar ? (
                               <img src={responsible.avatar} alt={responsible.name} className="w-6 h-6 rounded-full mr-2 border border-gray-200" />
                            ) : (
                                <div className="w-6 h-6 rounded-full mr-2 bg-gray-200 flex items-center justify-center"><UserIcon size={14}/></div>
                            )}
                            <select 
                              value={issue.responsibleId}
                              onChange={(e) => handleResponsibleChange(issue.id, e.target.value)}
                              className="bg-transparent text-sm text-gray-700 font-medium focus:outline-none cursor-pointer hover:text-blue-600 transition-colors appearance-none pr-4"
                            >
                              {MOCK_PEOPLE.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top pt-5 text-right">
                          <button 
                            onClick={() => handleDeleteIssue(issue.id)}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
                            title={t.buttons.delete}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
      
      <NewIssueModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleAddIssue}
        lang={lang}
      />
    </div>
  );
};

export default App;