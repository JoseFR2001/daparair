/**
 * Sanitizes personal data (license plates, DNI/CUIT/CUIL, emails, phone numbers,
 * and exact street heights) in compliance with Argentine Law 25.326.
 */
export function sanitizePiiText(text: string): string {
  return text
    .replace(/\b[A-Z]{2}[-\s]?\d{3}[-\s]?[A-Z]{2}\b/gi, '[vehículo]')
    .replace(/\b[A-Z]{3}[-\s]?\d{3}\b/gi, '[vehículo]')
    .replace(/\b(?:DNI|CUIT|CUIL)\s*[:.]?\s*[\d.-]{6,15}\b/gi, '[documento]')
    .replace(/\b\d{2}\.\d{3}\.\d{3}\b/g, '[documento]')
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '[contacto]')
    .replace(/\b(?:\+?\d{1,3}[\s-]?)?(?:\d{2,4}[\s-]?){2,3}\d{3,4}\b/g, (match) =>
      match.replace(/\D/g, '').length >= 7 ? '[teléfono]' : match,
    )
    .replace(
      /(?<![A-Za-zÁÉÍÓÚÜáéíóúüÑñ])(?:al\s+|n[°ºo.]?\s*)\d{2,5}\b/gi,
      'en la zona',
    )
    .replace(
      /\b((?:av(?:enida)?\.?|calle|bv\.?|bulevar|pasaje|diag(?:onal)?\.?)\s+[A-Za-zÁÉÍÓÚÜáéíóúüÑñ0-9.\s]{2,32}?)\s+\d{2,5}\b/gi,
      '$1 (zona)',
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
}
