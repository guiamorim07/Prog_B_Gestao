import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";

function DashboardProvisorio() {
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem("@ProgBGestao:token");
    navigate("/login");
  }

  return (
    <div style={{ padding: "2rem" }}>
      <h2>Login realizado com sucesso!</h2>
      <p>Área interna pronta para receber a tela de Produtos.</p>
      <button onClick={handleLogout}>Sair</button>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Register />} />
        <Route path="/dashboard" element={<DashboardProvisorio />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
  