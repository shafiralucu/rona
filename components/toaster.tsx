"use client";

import { useEffect, useState } from "react";

const EVENT = "rona:toast";
export const toast = (message: string) => window.dispatchEvent(new CustomEvent<string>(EVENT, { detail: message }));

export function Toaster() {
  const [message, setMessage] = useState<{ text: string; key: number } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let key = 0;
    const show = (event: Event) => {
      clearTimeout(timer);
      setMessage({ text: (event as CustomEvent<string>).detail, key: ++key });
      timer = setTimeout(() => setMessage(null), 2400);
    };
    window.addEventListener(EVENT, show);
    return () => { clearTimeout(timer); window.removeEventListener(EVENT, show); };
  }, []);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-5">
      {message && <p key={message.key} className="animate-rise rounded-full bg-berry px-5 py-3 font-semibold text-white shadow-lift">{message.text}</p>}
    </div>
  );
}
