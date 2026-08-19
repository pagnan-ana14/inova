import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";

function Cadastro() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");

  const [turmasSelecionadas, setTurmasSelecionadas] = useState([]);

  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const turmas = [
    // Ensino fundamental
    "6º A",
    "6º B",
    "6º C",
    "6º D",

    "7º A",
    "7º B",
    "7º C",

    "8º A",
    "8º B",
    "8º C",

    "9º A",
    "9º B",
    "9º C",

    // Ensino médio
    "1º A",
    "1º B",
    "1º C",

    "2º A",
    "2º B",
    "2º C",

    "3º A",
    "3º B",
    "3º C",

    // Técnico - Desenvolvimento de Sistemas
    "1º Técnico - Desenvolvimento de Sistemas",
    "2º Técnico - Desenvolvimento de Sistemas",
    "3º Técnico - Desenvolvimento de Sistemas",

    // Técnico - Marketing
    "1º Técnico - Marketing",
    "2º Técnico - Marketing",
    "3º Técnico - Marketing",

    // Técnico - Eletromecânica
    "1º Técnico - Eletromecânica",
    "2º Técnico - Eletromecânica",
    "3º Técnico - Eletromecânica",
  ];

  function alternarTurma(turma) {
    setTurmasSelecionadas((atual) => {
      if (atual.includes(turma)) {
        return atual.filter((item) => item !== turma);
      }

      return [...atual, turma];
    });
  }

  async function cadastrar(e) {
    e.preventDefault();

    setErro("");

    if (!nome.trim()) {
      setErro("Digite seu nome.");
      return;
    }

    if (!email.trim()) {
      setErro("Digite seu e-mail.");
      return;
    }

    if (!senha) {
      setErro("Digite uma senha.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não são iguais.");
      return;
    }

    if (senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (turmasSelecionadas.length === 0) {
      setErro("Selecione pelo menos uma turma.");
      return;
    }

    setCarregando(true);

    try {
      /*
       * 1. Cria o usuário no Supabase Authentication
       */
      const { data: authData, error: authError } =
        await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password: senha,
        });

      if (authError) {
        throw authError;
      }

      const usuario = authData?.user;

      if (!usuario) {
        throw new Error(
          "Não foi possível criar o usuário no Supabase."
        );
      }

      /*
       * 2. Cria ou atualiza o professor.
       *
       * O upsert evita o erro de registro duplicado
       * caso o professor já tenha sido criado.
       */
      const { data: professor, error: professorError } =
        await supabase
          .from("professores")
          .upsert(
            {
              nome: nome.trim(),
              email: email.trim().toLowerCase(),
              auth_user_id: usuario.id,
            },
            {
              onConflict: "auth_user_id",
            }
          )
          .select()
          .single();

      if (professorError) {
        throw professorError;
      }

      /*
       * 3. Por enquanto guardamos as turmas localmente.
       *
       * Depois vamos criar a tabela professor_turmas
       * para salvar isso definitivamente no Supabase.
       */
      localStorage.setItem(
        `turmas_${usuario.id}`,
        JSON.stringify(turmasSelecionadas)
      );

      /*
       * Também guardamos o professor atual para
       * conseguirmos utilizá-lo no Dashboard.
       */
      localStorage.setItem(
        "professor",
        JSON.stringify({
          id: professor?.id,
          auth_user_id: usuario.id,
          nome: nome.trim(),
          email: email.trim().toLowerCase(),
          turmas: turmasSelecionadas,
        })
      );

      /*
       * 4. Cadastro concluído.
       * Vai direto para o Dashboard.
       */
      navigate("/home");

    } catch (error) {
      console.error("Erro completo no cadastro:", error);

      setErro(
        error?.message ||
        "Não foi possível realizar o cadastro."
      );
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#f5f5f5",
        padding: "30px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "500px",
          maxWidth: "100%",
          background: "#ffffff",
          padding: "35px",
          borderRadius: "12px",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.10)",
          boxSizing: "border-box",
        }}
      >
        <h1
          style={{
            textAlign: "center",
            marginBottom: "30px",
          }}
        >
          Criar conta
        </h1>

        <form onSubmit={cadastrar}>

          {/* NOME */}
          <label>
            Nome
          </label>

          <input
            type="text"
            placeholder="Digite seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            style={inputStyle}
          />

          {/* EMAIL */}
          <label>
            E-mail
          </label>

          <input
            type="email"
            placeholder="Digite seu e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />

          {/* SENHA */}
          <label>
            Senha
          </label>

          <input
            type="password"
            placeholder="Digite sua senha"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            style={inputStyle}
          />

          {/* CONFIRMAR SENHA */}
          <label>
            Confirmar senha
          </label>

          <input
            type="password"
            placeholder="Digite a senha novamente"
            value={confirmarSenha}
            onChange={(e) => setConfirmarSenha(e.target.value)}
            style={inputStyle}
          />

          {/* TURMAS */}
          <h3 style={{ marginTop: "25px" }}>
            Turmas que você leciona
          </h3>

          <p>
            Selecione todas as turmas que fazem parte da sua grade:
          </p>

          <div
            style={{
              maxHeight: "250px",
              overflowY: "auto",
              border: "1px solid #ccc",
              padding: "10px",
              borderRadius: "6px",
              marginBottom: "20px",
              background: "#fff",
            }}
          >
            {turmas.map((turma) => (
              <label
                key={turma}
                style={{
                  display: "block",
                  padding: "7px 4px",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={turmasSelecionadas.includes(turma)}
                  onChange={() => alternarTurma(turma)}
                />

                {" "}

                {turma}
              </label>
            ))}
          </div>

          {/* TURMAS SELECIONADAS */}
          {turmasSelecionadas.length > 0 && (
            <div
              style={{
                background: "#eef6ff",
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "20px",
              }}
            >
              <strong>
                Turmas selecionadas:
              </strong>

              <p style={{ marginBottom: 0 }}>
                {turmasSelecionadas.join(", ")}
              </p>
            </div>
          )}

          {/* BOTÃO */}
          <button
            type="submit"
            disabled={carregando}
            style={{
              width: "100%",
              padding: "12px",
              cursor: carregando
                ? "not-allowed"
                : "pointer",
              fontSize: "16px",
            }}
          >
            {carregando
              ? "Cadastrando..."
              : "Cadastrar"}
          </button>
        </form>

        {/* ERRO */}
        {erro && (
          <p
            style={{
              color: "red",
              marginTop: "15px",
            }}
          >
            Erro: {erro}
          </p>
        )}

        {/* LOGIN */}
        <p style={{ marginTop: "20px" }}>
          Já possui uma conta?{" "}

          <Link to="/">
            Fazer login
          </Link>
        </p>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "11px",
  marginTop: "5px",
  marginBottom: "15px",
  boxSizing: "border-box",
  fontSize: "15px",
};

export default Cadastro;