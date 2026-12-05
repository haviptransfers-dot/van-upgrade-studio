import { languageFromPath, linkPath, type SiteLanguage } from "./languagePaths";

export const notFoundCopy: Record<SiteLanguage, { title: string; text: string; home: string }> = {
  en: { title: "Page not found", text: "The page you requested does not exist.", home: "Back to home" },
  el: { title: "Η σελίδα δεν βρέθηκε", text: "Η σελίδα που ζητήσατε δεν υπάρχει.", home: "Επιστροφή στην αρχική" },
  de: { title: "Seite nicht gefunden", text: "Die angeforderte Seite existiert nicht.", home: "Zur Startseite" },
  es: { title: "Página no encontrada", text: "La página solicitada no existe.", home: "Volver al inicio" },
  fr: { title: "Page introuvable", text: "La page demandée n’existe pas.", home: "Retour à l’accueil" },
  it: { title: "Pagina non trovata", text: "La pagina richiesta non esiste.", home: "Torna alla home" },
  he: { title: "הדף לא נמצא", text: "הדף שביקשתם אינו קיים.", home: "חזרה לדף הבית" },
  ar: { title: "الصفحة غير موجودة", text: "الصفحة التي طلبتها غير موجودة.", home: "العودة إلى الرئيسية" },
};

/** Script-free documents shared by static 404 delivery and the development server. */
export function notFoundDocument(path: string): string {
  const language = languageFromPath(path);
  const copy = notFoundCopy[language];
  return `<!doctype html><html lang="${language}" dir="${language === "he" || language === "ar" ? "rtl" : "ltr"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>404 – ${copy.title} | H&A Tours EE</title></head><body><main><h1>404 – ${copy.title}</h1><p>${copy.text}</p><a href="${linkPath("/", language)}">${copy.home}</a></main></body></html>`;
}