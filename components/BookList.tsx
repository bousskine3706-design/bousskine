
import React, { useState } from 'react';
import { Book, BookType } from '../types';
// Added missing Library import
import { Trash2, FileText, Download, ExternalLink, Filter, Library } from 'lucide-react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

interface BookListProps {
  books: Book[];
  searchTerm: string;
  onDelete: (id: string) => void;
  onUpdate: () => void;
}

const BookList: React.FC<BookListProps> = ({ books, searchTerm, onDelete, onUpdate }) => {
  const [filterCategory, setFilterCategory] = useState<string>('الكل');

  const categories = ['الكل', ...Array.from(new Set(books.map(b => b.category)))];

  const filteredBooks = books.filter(b => {
    const matchesSearch = b.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          b.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          b.keywords.some(k => k.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filterCategory === 'الكل' || b.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(books.map(({ coverImage, ...rest }) => rest));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, "National_Museum_Books_Inventory.xlsx");
  };

  const generatePDFCard = (book: Book) => {
    const doc = new jsPDF();
    doc.setR2L(true);
    doc.setFont("courier"); // Simplified for Arabic fallback in browser environments
    doc.text(`عنوان الكتاب: ${book.title}`, 190, 20, { align: 'right' });
    doc.text(`المؤلف: ${book.author}`, 190, 30, { align: 'right' });
    doc.text(`التصنيف: ${book.category}`, 190, 40, { align: 'right' });
    doc.text(`دار النشر: ${book.publisher}`, 190, 50, { align: 'right' });
    doc.text(`سنة النشر: ${book.yearOfPublication}`, 190, 60, { align: 'right' });
    doc.text(`ISBN: ${book.isbn}`, 190, 70, { align: 'right' });
    doc.text(`ملخص:`, 190, 80, { align: 'right' });
    doc.text(doc.splitTextToSize(book.summary, 160), 190, 90, { align: 'right' });
    
    doc.save(`${book.title}_Technical_Card.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-slate-100 dark:border-slate-700">
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Filter size={18} />
          <span className="text-sm font-medium">تصفية حسب المجال:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-3 py-1 text-xs rounded-full border transition-all ${filterCategory === cat ? 'bg-museum-primary text-white border-museum-primary' : 'bg-transparent text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-museum-primary'}`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="mr-auto">
           <button onClick={exportToExcel} className="flex items-center gap-2 text-xs bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 px-3 py-1.5 rounded-lg border border-green-200 dark:border-green-800 transition-all hover:bg-green-100">
             <Download size={14} />
             تصدير Excel
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredBooks.map(book => (
          <div key={book.id} className="group bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden hover:shadow-xl transition-all duration-300">
            <div className="relative aspect-[3/4] bg-slate-100 dark:bg-slate-700 flex items-center justify-center overflow-hidden">
              {book.coverImage ? (
                <img src={book.coverImage} alt={book.title} className="w-full h-full object-cover transition-transform group-hover:scale-105" />
              ) : (
                <FileText size={48} className="text-slate-300" />
              )}
              <div className="absolute top-2 right-2 flex gap-1">
                <span className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase ${book.type === BookType.Physical ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>
                  {book.type}
                </span>
                <span className="px-2 py-1 rounded-md text-[10px] font-bold uppercase bg-amber-100 text-amber-700">
                  {book.category}
                </span>
              </div>
            </div>
            
            <div className="p-5">
              <h3 className="font-bold text-slate-800 dark:text-white mb-1 line-clamp-1">{book.title}</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">{book.author}</p>
              
              <div className="flex flex-wrap gap-1 mb-4 h-6 overflow-hidden">
                {book.keywords.slice(0, 3).map((k, i) => (
                  <span key={i} className="text-[10px] text-slate-400 dark:text-slate-500 bg-slate-50 dark:bg-slate-900/50 px-2 py-0.5 rounded border border-slate-100 dark:border-slate-800">
                    #{k}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between border-t border-slate-50 dark:border-slate-700 pt-4">
                <div className="flex gap-2">
                  <button onClick={() => generatePDFCard(book)} className="p-2 text-slate-400 hover:text-museum-primary hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-all" title="تحميل البطاقة التقنية">
                    <FileText size={18} />
                  </button>
                  <button onClick={() => onDelete(book.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all" title="حذف الكتاب">
                    <Trash2 size={18} />
                  </button>
                </div>
                <span className="text-xs text-slate-400 font-medium">{book.yearOfPublication}</span>
              </div>
            </div>
          </div>
        ))}

        {filteredBooks.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400">
            <Library size={64} className="mb-4 opacity-20" />
            <p className="text-lg">لا توجد كتب مطابقة لنتائج البحث</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookList;
