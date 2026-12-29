import { useEffect, useState } from "react";

/** Espera a que el valor deje de cambiar, para no consultar en cada letra. */
export function useDebounced<T>(value: T, delay = 400) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}
