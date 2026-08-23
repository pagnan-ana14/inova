import { Link, useLocation, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";
import logo from "./pages/service/style/logo.jpeg";


function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  async function sair() {
    await supabase.auth.signOut();
    navigate("/");
  }

  function ativo(caminho) {
    return location.pathname === caminho ? "active" : "";
  }

  return (
    <header className="navbar">
      <div className="navbar-container">

        <Link to="/home" className="navbar-brand">
          <img src={logo} alt="Chronos" />
          <span>Chronos</span>
        </Link>

        <nav className="navbar-links">
          <Link to="/home" className={ativo("/home")}>
            Início
          </Link>

          <Link to="/agenda" className={ativo("/agenda")}>
            Laboratórios
          </Link>

          <Link to="/perfil" className={ativo("/perfil")}>
            Meu perfil
          </Link>
        </nav>

        <div className="navbar-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={sair}
          >
            Sair
          </button>
        </div>

      </div>
    </header>
  );
}

export default Navbar;