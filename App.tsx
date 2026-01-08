
import React, { useState, useEffect, useCallback } from 'react';
import { Book, BookType } from './types';
import { getAllBooks, saveBook, deleteBook, exportData, importData } from './db';
import BookList from './components/BookList';
import AddBookModal from './components/AddBookModal';
import StatsView from './components/StatsView';
import { Library, LayoutDashboard, Plus, Download, Upload, Sun, Moon } from 'lucide-react';

const App: React.FC = () => {
  const [books, setBooks] = useState<Book[]>([]);
  const [view, setView] = useState<'list' | 'stats'>('list');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [darkMode, setDarkMode] = useState(false);

  const fetchBooks = useCallback(async () => {
    const data = await getAllBooks();
    setBooks(data.sort((a, b) => b.createdAt - a.createdAt));
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleAddBook = async (book: Book) => {
    await saveBook(book);
    fetchBooks();
    setIsAddModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('هل أنت متأكد من حذف هذا الكتاب؟')) {
      await deleteBook(id);
      fetchBooks();
    }
  };

  const handleBackup = async () => {
    const data = await exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `museum_inventory_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          await importData(event.target?.result as string);
          alert('تم استرجاع البيانات بنجاح');
          fetchBooks();
        } catch (err) {
          alert('خطأ في استرجاع البيانات');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="min-h-screen pb-24 lg:pb-0 lg:pr-64 bg-museum-bg dark:bg-museum-dark transition-colors">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col fixed right-0 top-0 h-screen w-64 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-6 z-20">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 bg-museum-primary rounded-lg flex items-center justify-center">
            <Library className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-museum-primary dark:text-museum-secondary leading-tight">
            المتحف العمومي الوطني<br/><span className="text-sm font-normal text-slate-500">بتندوف</span>
          </h1>
        </div>

        <nav className="space-y-2 flex-grow">
          <button 
            onClick={() => setView('list')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'list' ? 'bg-museum-primary text-white shadow-lg' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            <Library size={20} />
            <span className="font-medium">المكتبة</span>
          </button>
          <button 
            onClick={() => setView('stats')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${view === 'stats' ? 'bg-museum-primary text-white shadow-lg' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
          >
            <LayoutDashboard size={20} />
            <span className="font-medium">الإحصائيات</span>
          </button>
        </nav>

        <div className="mt-auto space-y-2 border-t border-slate-100 dark:border-slate-800 pt-6">
          <button onClick={() => setDarkMode(!darkMode)} className="w-full flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            <span className="font-medium">{darkMode ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
          </button>
          <button onClick={handleBackup} className="w-full flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <Download size={20} />
            <span className="font-medium">نسخة احتياطية</span>
          </button>
          <label className="w-full flex items-center gap-3 px-4 py-3 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer transition-all">
            <Upload size={20} />
            <span className="font-medium">استرجاع</span>
            <input type="file" className="hidden" accept=".json" onChange={handleRestore} />
          </label>
        </div>
      </aside>

      {/* Header - Mobile */}
      <header className="lg:hidden flex items-center justify-between p-4 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 sticky top-0 z-10">
        <div className="flex items-center gap-2">
           <Library className="text-museum-primary w-6 h-6" />
           <span className="font-bold text-museum-primary dark:text-museum-secondary">متحف تندوف</span>
        </div>
        <button onClick={() => setDarkMode(!darkMode)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-full">
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      {/* Main Content Area */}
      <main className="p-4 lg:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
              {view === 'list' ? 'جرد الكتب' : 'لوحة الإحصائيات'}
            </h2>
            <p className="text-slate-500 text-sm">إدارة مقتنيات المكتبة الوطنية</p>
          </div>
          
          {view === 'list' && (
            <div className="flex items-center gap-3">
              <input 
                type="text" 
                placeholder="بحث سريع بالعنوان أو المؤلف..."
                className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 w-full md:w-64 focus:ring-2 focus:ring-museum-primary outline-none text-slate-700 dark:text-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button 
                onClick={() => setIsAddModalOpen(true)}
                className="bg-museum-primary hover:bg-museum-primary/90 text-white p-2 md:px-6 md:py-2.5 rounded-xl shadow-lg flex items-center gap-2 transition-all flex-shrink-0"
              >
                <Plus size={20} />
                <span className="hidden md:inline font-bold">إضافة كتاب جديد</span>
              </button>
            </div>
          )}
        </div>

        {view === 'list' ? (
          <BookList books={books} searchTerm={searchTerm} onDelete={handleDelete} onUpdate={fetchBooks} />
        ) : (
          <StatsView books={books} />
        )}
      </main>

      {/* Bottom Navigation - Mobile */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-around p-3 z-20">
        <button onClick={() => setView('list')} className={`flex flex-col items-center gap-1 ${view === 'list' ? 'text-museum-primary' : 'text-slate-400'}`}>
          <Library size={24} />
          <span className="text-xs">المكتبة</span>
        </button>
        <button onClick={() => setIsAddModalOpen(true)} className="bg-museum-primary text-white p-4 rounded-full -mt-10 shadow-xl">
          <Plus size={24} />
        </button>
        <button onClick={() => setView('stats')} className={`flex flex-col items-center gap-1 ${view === 'stats' ? 'text-museum-primary' : 'text-slate-400'}`}>
          <LayoutDashboard size={24} />
          <span className="text-xs">إحصائيات</span>
        </button>
      </nav>

      {isAddModalOpen && (
        <AddBookModal 
          onClose={() => setIsAddModalOpen(false)} 
          onSave={handleAddBook} 
        />
      )}
    </div>
  );
};

export default App;
