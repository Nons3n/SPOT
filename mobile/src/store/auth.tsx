import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { accounts } from "../services/accounts";
import { setSessionExpiredHandler, setSessionToken } from "../services/api";
import { tokenStorage } from "../services/tokenStorage";

type Auth = {
  /** Falso mientras se lee la sesión guardada en el teléfono. */
  ready: boolean;
  signedIn: boolean;
  startSession: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const forget = useCallback(async () => {
    setSessionToken(null);
    setToken(null);
    // Los datos personales no deben quedar para la próxima cuenta.
    queryClient.removeQueries({ queryKey: ["mine"] });
    await tokenStorage.clear();
  }, [queryClient]);

  useEffect(() => {
    setSessionExpiredHandler(forget);
    tokenStorage
      .get()
      .catch(() => null)
      .then((saved) => {
        setSessionToken(saved);
        setToken(saved);
        setReady(true);
      });
  }, [forget]);

  const value = useMemo<Auth>(
    () => ({
      ready,
      signedIn: token !== null,
      startSession: async (newToken) => {
        setSessionToken(newToken);
        setToken(newToken);
        await tokenStorage.set(newToken);
      },
      signOut: async () => {
        if (token) await accounts.signOut(token);
        await forget();
      },
    }),
    [ready, token, forget],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth necesita AuthProvider.");
  return auth;
}
