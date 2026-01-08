
export enum BookType {
  Physical = 'ورقي',
  Digital = 'رقمي'
}

export interface Book {
  id: string;
  title: string;
  subtitle?: string;
  author: string;
  translator?: string;
  publisher: string;
  placeOfPublication: string;
  yearOfPublication: number;
  edition: string;
  pageCount: number;
  language: string;
  category: string;
  summary: string;
  keywords: string[];
  isbn: string;
  legalDeposit: string;
  type: BookType;
  coverImage?: string; // Base64
  createdAt: number;
}

export type BookStats = {
  totalBooks: number;
  byCategory: { name: string; count: number }[];
  byLanguage: { name: string; count: number }[];
  byYear: { year: number; count: number }[];
};
