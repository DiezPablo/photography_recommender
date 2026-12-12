// Spec 031d2: excepciones del medidor de escritorio. Vacío a propósito: cada una llevaría su motivo.
export interface Excepcion {
  tipo: string;
  selector: string;
  motivo: string;
}

export const EXCEPCIONES: Excepcion[] = [];
