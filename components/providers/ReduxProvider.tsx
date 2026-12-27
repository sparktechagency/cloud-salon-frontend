"use client";

import { Provider } from "react-redux";
import { store } from "@/utils/store";
import { AuthInitializer } from "./AuthInitializer";

// The store reads the saved session as soon as it is created in the browser, while the server always
// renders signed out. React needs the same state for its first render, then switches to the real one.
const serverState = { ...store.getState(), auth: { token: null, refreshToken: null, user: null } };

export default function ReduxProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Provider store={store} serverState={serverState}>
      <AuthInitializer />
      {children}
    </Provider>
  );
}
