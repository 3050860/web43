"use client";
import { Provider } from "react-redux";
import { PersistGate } from "redux-persist/integration/react";
import { store, persistor } from "./store";
import Loader from "@/components/ReUseableComponents/Loader";
import { useState, useEffect } from "react";

export function Providers({ children }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <Loader />;
  }

  return (
    <Provider store={store}>
      <PersistGate 
        loading={<Loader />} 
        persistor={persistor}
      >
        {children}
      </PersistGate>
    </Provider>
  );
}

// Add display name
Providers.displayName = 'Providers';