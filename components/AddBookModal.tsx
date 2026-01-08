
import React, { useState, useRef } from 'react';
import { X, Camera, Sparkles, Loader2, Save, Plus, AlertCircle, CheckCircle2, BookOpen, User, ExternalLink, ClipboardCheck, Globe } from 'lucide-react';
import { Book, BookType } from '../types';
import { analyzeBookImage, suggestEnrichment, validateAndFetchByISBN } from '../geminiService';

interface AddBookModalProps {
  onClose: () => void;
  onSave: (book: Book) => void;
}

const AddBookModal: React.FC<AddBookModalProps> = ({ onClose, onSave }) => {
  const [loading, setLoading] = useState(false);
  const [isbnLoading, setIsbnLoading] = useState(false);
  const [isbnError, setIsbnError] = useState<string | null>(null);
  const [isbnSuccess, setIsbnSuccess] = useState(false);
  const [fetchedBookData, setFetchedBookData] = useState<any>(null);
  const [sources, setSources] = useState<{title: string, url: string}[]>([]);
  const [formData, setFormData] = useState<Partial<Book>>({
    type: BookType.Physical,
    language: 'العربية',
    keywords: [],
    isbn: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    if (name === 'isbn') {
      setIsbnError(null);
      setIsbnSuccess(false);
      setFetchedBookData(null);
      setSources([]);
    }
  };

  const handleAIISBNCheck = async () => {
    if (!formData.isbn) {
      setIsbnError("يرجى إدخال رقم ISBN أولاً");
      return;
    }

    setIsbnLoading(true);
    setIsbnError(null);
    setIsbnSuccess(false);
    setFetchedBookData(null);
    setSources([]);

    try {
      const result = await validateAndFetchByISBN(formData.isbn);
      if (result.isValid) {
        setIsbnSuccess(true);
        if (result.bookData) {
          setFetchedBookData(result.bookData);
        }
        if (result.sources) {
          setSources(result.sources);
        }
      } else {
        setIsbnError(result.reason || "رقم ISBN غير صالح حسب قواعد البيانات العالمية");
      }
    } catch (err) {
      setIsbnError("فشل الاتصال بخدمة البحث والتحقق الذكية");
    } finally {
      setIsbnLoading(false);
    }
  };

  const applyFetchedData = () => {
    if (fetchedBookData) {
      setFormData(prev => ({
        ...prev,
        title: fetchedBookData.title || prev.title,
        author: fetchedBookData.author || prev.author,
        publisher: fetchedBookData.publisher || prev.publisher,
        yearOfPublication: fetchedBookData.yearOfPublication || prev.yearOfPublication,
        pageCount: fetchedBookData.pageCount || prev.pageCount,
        category: fetchedBookData.category || prev.category,
        summary: fetchedBookData.summary || prev.summary,
      }));
      setFetchedBookData(null);
    }
  };

  const handleImageCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLoading(true);
      try {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const base64 = event.target?.result as string;
          setFormData(prev => ({ ...prev, coverImage: base64 }));
          
          try {
            const aiData = await analyzeBookImage(base64);
            setFormData(prev => ({ ...prev, ...aiData }));
          } catch (err) {
            console.error("AI Analysis failed:", err);
            alert("فشل التعرف الذكي، يرجى إدخال البيانات يدوياً");
          } finally {
            setLoading(false);
          }
        };
        reader.readAsDataURL(file);
      } catch (err) {
        setLoading(false);
      }
    }
  };

  const handleSuggest = async () => {
    if (!formData.title || !formData.author) {
      alert("يرجى إدخال العنوان والمؤلف أولاً للحصول على اقتراحات");
      return;
    }
    setLoading(true);
    try {
      const enrichment = await suggestEnrichment(formData.title, formData.author);
      setFormData(prev => ({ ...prev, ...enrichment }));
    } catch (err) {
      alert("فشل الحصول على اقتراحات");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.author) {
      alert("العنوان والمؤلف حقول إجبارية");
      return;
    }

    if (formData.isbn && !isbnSuccess && isbnError) {
       if (!confirm("رقم ISBN قد يكون غير صحيح. هل تريد الحفظ على أي حال؟")) return;
    }
    
    const newBook: Book = {
      id: crypto.randomUUID(),
      title: formData.title || '',
      subtitle: formData.subtitle,
      author: formData.author || '',
      translator: formData.translator,
      publisher: formData.publisher || '',
      placeOfPublication: formData.placeOfPublication || '',
      yearOfPublication: Number(formData.yearOfPublication) || new Date().getFullYear(),
      edition: formData.edition || 'الأولى',
      pageCount: Number(formData.pageCount) || 0,
      language: formData.language || 'العربية',
      category: formData.category || 'غير مصنف',
      summary: formData.summary || '',
      keywords: Array.isArray(formData.keywords) ? formData.keywords : [],
      isbn: formData.isbn || '',
      legalDeposit: formData.legalDeposit || '',
      type: formData.type as BookType,
      coverImage: formData.coverImage,
      createdAt: Date.now()
    };
    
    onSave(newBook);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-museum-primary text-white">
          <div className="flex items-center gap-3">
            <Plus className="w-6 h-6" />
            <h2 className="text-xl font-bold">إضافة كتاب جديد للجرد</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-grow overflow-y-auto p-6 md:p-8">
          <form id="bookForm" onSubmit={handleSubmit} className="space-y-8">
            {/* ISBN Internet Search Section */}
            <div className="bg-slate-50 dark:bg-slate-800/40 p-5 rounded-2xl border border-slate-100 dark:border-slate-700">
               <div className="flex flex-col gap-6">
                  <div className="flex-grow space-y-2">
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <Globe size={16} className="text-museum-secondary" />
                      بحث في كافة مواقع الإنترنت برقم ISBN
                    </label>
                    <div className="flex gap-2">
                      <input 
                        name="isbn" 
                        value={formData.isbn || ''} 
                        onChange={handleInputChange} 
                        type="text" 
                        className={`flex-grow bg-white dark:bg-slate-800 border rounded-xl px-4 py-3 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white text-lg font-mono ${isbnError ? 'border-red-500' : isbnSuccess ? 'border-green-500' : 'border-slate-200 dark:border-slate-700'}`} 
                        placeholder="أدخل رقم ISBN للبحث الشامل..."
                      />
                      <button 
                        type="button" 
                        onClick={handleAIISBNCheck} 
                        disabled={isbnLoading || !formData.isbn}
                        className="bg-museum-primary text-white px-6 rounded-xl hover:bg-museum-primary/90 transition-all disabled:opacity-50 flex items-center gap-2 font-bold"
                      >
                        {isbnLoading ? <Loader2 size={20} className="animate-spin" /> : <Globe size={20} />}
                        <span className="hidden md:inline">بحث شامل</span>
                      </button>
                    </div>
                    {isbnError && (
                      <div className="flex items-center gap-1 text-red-500 text-xs mt-1">
                        <AlertCircle size={14} />
                        <span>{isbnError}</span>
                      </div>
                    )}
                  </div>

                  {(fetchedBookData || sources.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in slide-in-from-bottom-4 duration-300">
                       {/* Data Preview */}
                       {fetchedBookData && (
                        <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-green-100 dark:border-green-900 shadow-sm">
                          <h4 className="text-xs font-bold text-green-600 dark:text-green-400 mb-2 flex items-center gap-1">
                            <ClipboardCheck size={14} /> تم استرداد البيانات من الويب:
                          </h4>
                          <div className="space-y-1 text-sm">
                              <p className="font-bold text-slate-800 dark:text-slate-200 line-clamp-1 flex items-center gap-2">
                                <BookOpen size={14} className="text-slate-400" /> {fetchedBookData.title}
                              </p>
                              <p className="text-slate-500 dark:text-slate-400 flex items-center gap-2">
                                <User size={14} className="text-slate-400" /> {fetchedBookData.author}
                              </p>
                              <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-50 dark:border-slate-700">
                                <span className="text-xs text-slate-400">{fetchedBookData.publisher}</span>
                                <button 
                                    type="button" 
                                    onClick={applyFetchedData}
                                    className="text-xs bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 px-3 py-1 rounded-lg border border-green-200 dark:border-green-800 hover:bg-green-100 transition-colors font-bold"
                                >
                                  تطبيق كافة البيانات
                                </button>
                              </div>
                          </div>
                        </div>
                       )}

                       {/* Sources Preview */}
                       {sources.length > 0 && (
                        <div className="bg-slate-100/50 dark:bg-slate-900/30 p-4 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                           <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-2 flex items-center gap-1">
                             <Globe size={14} /> المصادر الموثقة من الإنترنت:
                           </h4>
                           <div className="space-y-2 max-h-24 overflow-y-auto pr-1">
                             {sources.map((source, idx) => (
                               <a key={idx} href={source.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-2 p-1.5 bg-white dark:bg-slate-800 rounded border border-slate-100 dark:border-slate-700 hover:text-museum-primary transition-colors">
                                  <span className="text-[10px] font-medium truncate flex-grow text-slate-600 dark:text-slate-400">{source.title}</span>
                                  <ExternalLink size={12} className="shrink-0 opacity-50" />
                               </a>
                             ))}
                           </div>
                        </div>
                       )}
                    </div>
                  )}
               </div>
            </div>

            {/* AI Image Scan Magic */}
            <div className="bg-museum-bg dark:bg-slate-800/50 p-6 rounded-2xl border-2 border-dashed border-museum-secondary/30 flex flex-col md:flex-row items-center gap-6">
              <div 
                className="w-32 h-44 bg-slate-100 dark:bg-slate-700 rounded-xl flex flex-col items-center justify-center border border-slate-200 dark:border-slate-600 cursor-pointer overflow-hidden relative group shrink-0"
                onClick={() => fileInputRef.current?.click()}
              >
                {formData.coverImage ? (
                  <img src={formData.coverImage} className="w-full h-full object-cover" />
                ) : (
                  <>
                    <Camera className="text-slate-400 mb-2" size={32} />
                    <span className="text-[10px] text-slate-500 font-bold">مسح الغلاف</span>
                  </>
                )}
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                   <Camera className="text-white" size={24} />
                </div>
                <input type="file" hidden ref={fileInputRef} accept="image/*" onChange={handleImageCapture} />
              </div>
              
              <div className="flex-grow space-y-3">
                <h3 className="font-bold text-museum-primary dark:text-museum-secondary flex items-center gap-2 text-lg">
                  <Camera size={20} />
                  تعرف ذكي عبر الكاميرا
                </h3>
                <p className="text-sm text-slate-500 leading-relaxed">
                  إذا لم يتوفر رقم ISBN، يمكنك تصوير غلاف الكتاب وسيقوم الذكاء الاصطناعي باستخراج البيانات من الصورة مباشرة.
                </p>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    disabled={loading}
                    onClick={() => fileInputRef.current?.click()}
                    className="bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 px-5 py-2.5 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-all flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="animate-spin" size={18} /> : <Camera size={18} />}
                    تصوير الغلاف
                  </button>
                  <button 
                    type="button" 
                    disabled={loading || !formData.title}
                    onClick={handleSuggest}
                    className="bg-museum-secondary hover:bg-museum-secondary/90 text-museum-primary px-5 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center gap-2"
                  >
                    <Sparkles size={18} />
                    تحسين البيانات المكتوبة
                  </button>
                </div>
              </div>
            </div>

            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">عنوان الكتاب *</label>
                <input required name="title" value={formData.title || ''} onChange={handleInputChange} type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">اسم المؤلف *</label>
                <input required name="author" value={formData.author || ''} onChange={handleInputChange} type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">دار النشر</label>
                <input name="publisher" value={formData.publisher || ''} onChange={handleInputChange} type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">سنة النشر</label>
                <input name="yearOfPublication" value={formData.yearOfPublication || ''} onChange={handleInputChange} type="number" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">المجال / التصنيف</label>
                <input name="category" value={formData.category || ''} onChange={handleInputChange} type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" placeholder="مثال: تاريخ، علوم، أدب..." />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">اللغة</label>
                <select name="language" value={formData.language} onChange={handleInputChange} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white">
                  <option value="العربية">العربية</option>
                  <option value="الأمازيغية">الأمازيغية</option>
                  <option value="الفرنسية">الفرنسية</option>
                  <option value="الإنجليزية">الإنجليزية</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>
            </div>

            {/* Detailed Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">الإيداع القانوني</label>
                <input name="legalDeposit" value={formData.legalDeposit || ''} onChange={handleInputChange} type="text" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">عدد الصفحات</label>
                <input name="pageCount" value={formData.pageCount || ''} onChange={handleInputChange} type="number" className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">نوع الكتاب</label>
                <div className="flex gap-4 pt-2">
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="type" value={BookType.Physical} checked={formData.type === BookType.Physical} onChange={handleInputChange} className="accent-museum-primary" />
                      <span className="text-sm dark:text-slate-300">ورقي</span>
                   </label>
                   <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="type" value={BookType.Digital} checked={formData.type === BookType.Digital} onChange={handleInputChange} className="accent-museum-primary" />
                      <span className="text-sm dark:text-slate-300">رقمي</span>
                   </label>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">ملخص الكتاب</label>
              <textarea name="summary" value={formData.summary || ''} onChange={handleInputChange} rows={4} className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white resize-none" placeholder="نبذة مختصرة عن محتوى الكتاب..." />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">كلمات مفتاحية (مفصولة بفاصلة)</label>
              <input 
                type="text" 
                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-museum-primary outline-none dark:text-white" 
                value={formData.keywords?.join('، ')}
                onChange={(e) => setFormData(prev => ({ ...prev, keywords: e.target.value.split(/[،,]/).map(s => s.trim()).filter(s => s !== '') }))}
                placeholder="تاريخ، ثقافة، تندوف..."
              />
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3 bg-slate-50 dark:bg-slate-900">
           <button onClick={onClose} className="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-100 transition-all">
             إلغاء
           </button>
           <button form="bookForm" type="submit" className="px-10 py-2.5 rounded-xl bg-museum-primary text-white font-bold shadow-lg hover:shadow-xl hover:bg-museum-primary/90 transition-all flex items-center gap-2">
             <Save size={18} />
             حفظ الكتاب
           </button>
        </div>
      </div>
    </div>
  );
};

export default AddBookModal;
