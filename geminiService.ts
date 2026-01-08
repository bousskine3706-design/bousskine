
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeBookImage = async (base64Image: string) => {
  const model = "gemini-3-flash-preview";
  
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image.split(',')[1] || base64Image,
          },
        },
        {
          text: "استخرج بيانات الكتاب من هذه الصورة (الغلاف أو صفحة العنوان). يرجى تقديم النتائج باللغة العربية ككائن JSON يحتوي على الحقول التالية: title, subtitle, author, publisher, yearOfPublication, edition, pageCount, category, summary, keywords (array), isbn, legalDeposit. إذا لم تكن متأكدًا من حقل ما، اتركه فارغًا.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          author: { type: Type.STRING },
          publisher: { type: Type.STRING },
          yearOfPublication: { type: Type.NUMBER },
          edition: { type: Type.STRING },
          pageCount: { type: Type.NUMBER },
          category: { type: Type.STRING },
          summary: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          isbn: { type: Type.STRING },
          legalDeposit: { type: Type.STRING },
        },
      },
    },
  });

  return JSON.parse(response.text);
};

export const suggestEnrichment = async (title: string, author: string) => {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `اقترح تصنيفاً وملخصاً وكلمات مفتاحية لكتاب بعنوان "${title}" للمؤلف "${author}". أجب بصيغة JSON فقط.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          summary: { type: Type.STRING },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
      },
    },
  });
  return JSON.parse(response.text);
};

export const validateAndFetchByISBN = async (isbn: string) => {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `استخدم محرك بحث جوجل للبحث في كافة مواقع الإنترنت عن الكتاب ذو رقم ISBN: "${isbn}". 
    تحقق من صحة الرقم واستخرج أدق البيانات المتاحة (العنوان، المؤلف، الناشر، سنة النشر، عدد الصفحات، التصنيف، وملخص). 
    أجب بصيغة JSON فقط توضح الحالة والبيانات.`,
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          isValid: { type: Type.BOOLEAN },
          reason: { type: Type.STRING, description: "سبب عدم الصحة إن وجد" },
          bookData: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              author: { type: Type.STRING },
              publisher: { type: Type.STRING },
              yearOfPublication: { type: Type.NUMBER },
              pageCount: { type: Type.NUMBER },
              category: { type: Type.STRING },
              summary: { type: Type.STRING }
            }
          }
        },
        required: ["isValid"]
      },
    },
  });

  const json = JSON.parse(response.text);
  
  // Extract search grounding sources
  const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.map((chunk: any) => ({
    title: chunk.web?.title || "مصدر خارجي",
    url: chunk.web?.uri
  })).filter((s: any) => s.url) || [];

  return { ...json, sources };
};
