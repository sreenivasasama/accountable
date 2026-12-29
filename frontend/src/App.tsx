import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router";
import { Layout } from "./components/Layout";
import { Contact } from "./pages/Contact";
import { Contacts } from "./pages/Contacts";
import { Dashboard } from "./pages/Dashboard";
import { Deal } from "./pages/Deal";
import { Deals } from "./pages/Deals";
import { Organization } from "./pages/Organization";
import { Organizations } from "./pages/Organizations";
import { Pipeline } from "./pages/Pipeline";

// The server is on this computer, so calls go ahead even with no network, and failures show at once.
const client = new QueryClient({
  defaultOptions: {
    queries: { networkMode: "always", retry: false },
    mutations: { networkMode: "always" },
  },
});

export function App() {
  return (
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/organizations" element={<Organizations />} />
            <Route path="/organizations/:id" element={<Organization />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/contacts/:id" element={<Contact />} />
            <Route path="/deals" element={<Deals />} />
            <Route path="/deals/:id" element={<Deal />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="*" element={<p>That page does not exist.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
