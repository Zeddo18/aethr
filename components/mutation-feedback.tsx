"use client";

import { createContext, useActionState, useContext, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/app/actions";

const SuccessNotice = createContext<(message: string) => void>(() => {});

export function MutationFeedback({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<{ message: string }>();
  return (
    <SuccessNotice.Provider value={message => setNotice({ message })}>
      <div role="status" aria-atomic="true">
        {notice && <p className="mb-3 rounded-xl border border-line p-3 text-sm text-accent">{notice.message}</p>}
      </div>
      {children}
    </SuccessNotice.Provider>
  );
}

export function useMutationForm(
  mutate: (state: FormState, data: FormData) => Promise<FormState>,
  onSuccess?: () => void,
  announce = false,
) {
  const submitLock = useRef(false);
  const notify = useContext(SuccessNotice);
  const [state, action, pending] = useActionState(async (previous: FormState, data: FormData) => {
    try {
      const result = await mutate(previous, data);
      if (result?.message) {
        if (announce) notify(result.message);
        onSuccess?.();
      }
      return result;
    } finally {
      submitLock.current = false;
    }
  }, undefined);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (submitLock.current || pending) event.preventDefault();
    else submitLock.current = true;
  }

  return { state, action, pending, onSubmit };
}

export function MutationError({ state }: { state: FormState }) {
  return state?.error ? <p role="alert" className="text-sm text-red-400">{state.error}</p> : null;
}
