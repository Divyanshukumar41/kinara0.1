import { format, isToday, isYesterday, parseISO } from 'date-fns';
export const formatDate = (date, pattern = 'MMM d, yyyy') => date ? format(typeof date === 'string' ? parseISO(date) : date, pattern) : '';
export const relativeDate = (date) => { if (!date) return ''; const parsed = typeof date === 'string' ? parseISO(date) : date; if (isToday(parsed)) return 'Today'; if (isYesterday(parsed)) return 'Yesterday'; return format(parsed, 'MMM d'); };
export const stripHtml = (html = '') => { const node = document.createElement('div'); node.innerHTML = html; return node.textContent || node.innerText || ''; };
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => error?.response?.data?.message || error?.message || fallback;
