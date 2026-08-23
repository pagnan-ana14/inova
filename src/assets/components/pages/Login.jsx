import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";


import logo from "./service/style/logo.jpeg";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [entrando, setEntrando] = useState(false);

  async function entrar(e) {
    e.preventDefault();

    setErro("");

    if (!email || !senha) {
      setErro("Preencha seu e-mail e sua senha.");
      return;
    }

    setEntrando(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });

      console.log("Resultado do login:", data);

      if (error) {
        console.error("Erro do login:", error);

        if (error.message === "Invalid login credentials") {
          setErro("E-mail ou senha incorretos.");
        } else {
          setErro(error.message);
        }

        setEntrando(false);
        return;
      }

      if (data?.user) {
        navigate("/home", { replace: true });
      }
    } catch (error) {
      console.error("Erro completo:", error);
      setErro("Não foi possível realizar o login.");
      setEntrando(false);
    }
  }

  return (
    <main className="auth-page">

      {/* LADO DA MARCA */}
      <section className="auth-brand">

        <div className="brand-content">

          <img
            src={logo}
            alt="Chronos"
            className="auth-logo"
          />

          <div className="brand-line"></div>

          <h1>
            Reserve seu tempo.
            <br />
            Use seu potencial.
          </h1>

          <p>
            Sistema inteligente de gerenciamento e reserva
            dos laboratórios de informática.
          </p>

          <div className="brand-info">
            <span>CHRONOS</span>
            <span>•</span>
            <span>LABORATÓRIO DE INFORMÁTICA</span>
          </div>

        </div>

        <div className="brand-decoration decoration-one"></div>
        <div className="brand-decoration decoration-two"></div>

      </section>


      {/* LADO DO LOGIN */}
      <section className="auth-form-area">

        <div className="auth-card">

          <div className="mobile-logo">
            <img src={logo} alt="Chronos" />
          </div>

          <div className="auth-header">

            <span className="auth-eyebrow">
              ÁREA DO PROFESSOR
            </span>

            <h2>
              Bem-vindo de volta
            </h2>

            <p>
              Entre na sua conta para acessar seus laboratórios.
            </p>

          </div>


          <form onSubmit={entrar}>

            <div className="form-group">

              <label htmlFor="email">
                E-mail
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="professor@escola.com"
                autoComplete="email"
              />

            </div>


            <div className="form-group">

              <div className="label-row">

                <label htmlFor="senha">
                  Senha
                </label>

              </div>

              <input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
              />

            </div>


            {erro && (
              <div className="auth-error">
                <span>!</span>
                <p>{erro}</p>
              </div>
            )}


            <button
              type="submit"
              className="auth-button"
              disabled={entrando}
            >
              {entrando ? (
                <>
                  <span className="button-spinner"></span>
                  Entrando...
                </>
              ) : (
                "Entrar"
              )}
            </button>

          </form>


          <div className="auth-divider">
            <span>ou</span>
          </div>


          <div className="register-box">

            <div>
              <strong>
                Ainda não possui uma conta?
              </strong>

              <p>
                Cadastre-se para começar a utilizar o Chronos.
              </p>
            </div>

            <Link
              to="/cadastro"
              className="register-button"
            >
              Criar conta
            </Link>

          </div>


          <div className="auth-footer">
            <span>Chronos</span>
            <span>© 2026</span>
          </div>

        </div>

      </section>

    </main>
  );
}

export default Login;