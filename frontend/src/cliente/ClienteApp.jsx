import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext.jsx";
import App from "./app/App.jsx";
import "./interfaces/inicio-cliente/inicio-cliente.css";
import "./styles/interfaces.css";
import "./interfaces/veterinario/veterinario.css";

export default function ClienteApp() {
  return (
    <BrowserRouter>
      <AuthProvider><App /></AuthProvider>
    </BrowserRouter>
  );
}
