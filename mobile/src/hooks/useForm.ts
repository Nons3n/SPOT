import { useState } from "react";

import { ApiError } from "../services/api";

/** Envía un formulario corto y guarda sus errores por campo. */
export function useForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);

  /** `fields` son los campos visibles; cualquier otro error se muestra como general. */
  async function submit(fields: string[], action: () => Promise<void>) {
    setErrors({});
    setSending(true);
    try {
      await action();
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      const visible = fields.some((field) => error.fields[field]);
      setErrors(visible ? error.fields : { form: error.message });
    } finally {
      setSending(false);
    }
  }

  return { errors, sending, submit };
}
