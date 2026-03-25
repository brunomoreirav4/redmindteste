import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Função para converter data ISO para formato date input local (YYYY-MM-DD)
// sem problemas de timezone
export function formatDateForInput(dateString: string | null | undefined): string {
  if (!dateString) return "";
  
  // Se já está no formato correto (YYYY-MM-DD), retorna direto
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }
  
  // Se contém T (ISO format), extrai apenas a parte da data
  if (dateString.includes('T')) {
    return dateString.split('T')[0];
  }
  
  // Tenta extrair YYYY-MM-DD de qualquer formato
  const match = dateString.match(/(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  
  return dateString;
}

// Função para preparar data para salvar no banco (evita problema de timezone)
// Garante que a data seja salva como está, sem conversão de timezone
export function prepareDateForDatabase(dateString: string | null | undefined): string | null {
  if (!dateString || dateString.trim() === '') return null;
  
  // Extrai apenas YYYY-MM-DD de qualquer formato
  let datePart = dateString;
  
  if (dateString.includes('T')) {
    datePart = dateString.split('T')[0];
  }
  
  const match = datePart.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    // Retorna com T12:00:00 para evitar problemas de timezone no fuso horário brasileiro
    return `${match[1]}-${match[2]}-${match[3]}T12:00:00`;
  }
  
  return datePart;
}

// Função para formatar data para exibição (dd/MM/yyyy) sem problemas de timezone
// Recebe uma data no formato YYYY-MM-DD e retorna dd/MM/yyyy
export function formatDateForDisplay(dateString: string | null | undefined): string {
  if (!dateString) return "-";
  
  // Extrai apenas a parte da data se for ISO format
  const datePart = dateString.split('T')[0];
  
  // Separa ano, mês e dia
  const [year, month, day] = datePart.split('-');
  
  // Retorna no formato brasileiro dd/MM/yyyy
  return `${day}/${month}/${year}`;
}
