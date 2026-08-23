import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";
import logo from "./service/style/logo.jpeg";
import "./service/style/global.css";

function Cadastro() {
  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");

  const [turmasSelecionadas, setTurmasSelecionadas] = useState([]);
  const [disciplinasSelecionadas, setDisciplinasSelecionadas] = useState([]);

  const [turmasAbertas, setTurmasAbertas] = useState(false);
  const [disciplinasAbertas, setDisciplinasAbertas] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [carregando, setCarregando] = useState(false);

  const turmas = [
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
    "1º A",
    "1º B",
    "1º C",
    "2º A",
    "2º B",
    "2º C",
    "3º A",
    "3º B",
    "3º C",
    "1º Técnico - Desenvolvimento de Sistemas",
    "2º Técnico - Desenvolvimento de Sistemas",
    "3º Técnico - Desenvolvimento de Sistemas",
    "1º Técnico - Marketing",
    "2º Técnico - Marketing",
    "3º Técnico - Marketing",
    "1º Técnico - Eletromecânica",
    "2º Técnico - Eletromecânica",
    "3º Técnico - Eletromecânica",
  ];

  const disciplinas = [
    { nome: "Literatura", prioridade: true },
    { nome: "Inglês", prioridade: true },
    { nome: "Português", prioridade: true },
    { nome: "Redação e Leitura", prioridade: false },
    { nome: "Robótica", prioridade: false },
    { nome: "Matemática", prioridade: false },
    { nome: "Educação Digital", prioridade: false },
    { nome: "Prog. no Des. de Sistemas", prioridade: false },
    { nome: "Análise e Projeto de Sistemas", prioridade: false },
    { nome: "Back-end", prioridade: false },
    { nome: "Banco de Dados", prioridade: false },
    { nome: "Ciências de Dados", prioridade: false },
    { nome: "Programação Mobile", prioridade: false },
    { nome: "Front-end", prioridade: false },
  ];

  function alternarTurma(turma) {
    setTurmasSelecionadas((atual) =>
      atual.includes(turma)
        ? atual.filter((item) => item !== turma)
        : [...atual, turma]
    );
  }

  function alternarDisciplina(disciplina) {
    setDisciplinasSelecionadas((atual) =>
      atual.includes(disciplina)
        ? atual.filter((item) => item !== disciplina)
        : [...atual, disciplina]
    );
  }

  async function cadastrar(e) {
    e.preventDefault();

    setErro("");
    setSucesso("");

    const nomeLimpo = nome.trim();
    const emailLimpo = email.trim().toLowerCase();

    if (!nomeLimpo) {
      setErro("Digite seu nome.");
      return;
    }

    if (!emailLimpo) {
      setErro("Digite seu e-mail.");
      return;
    }

    if (!senha) {
      setErro("Digite uma senha.");
      return;
    }

    if (senha.length < 6) {
      setErro("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não são iguais.");
      return;
    }

    if (turmasSelecionadas.length === 0) {
      setErro("Selecione pelo menos uma turma.");
      setTurmasAbertas(true);
      return;
    }

    if (disciplinasSelecionadas.length === 0) {
      setErro("Selecione pelo menos uma matéria.");
      setDisciplinasAbertas(true);
      return;
    }

    setCarregando(true);

    try {
      const { data: authData, error: authError } =
        await supabase.auth.signUp({
          email: emailLimpo,
          password: senha,
        });

      if (authError) {
        throw authError;
      }

      const usuario = authData?.user;

      if (!usuario) {
        throw new Error("Não foi possível criar o usuário.");
      }

      const { data: professor, error: professorError } =
        await supabase
          .from("professores")
          .upsert(
            {
              nome: nomeLimpo,
              email: emailLimpo,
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

      if (!professor?.id) {
        throw new Error(
          "Não foi possível identificar o professor criado."
        );
      }

      const { data: turmasBanco, error: turmasError } =
        await supabase
          .from("turmas")
          .select("id, nome")
          .in("nome", turmasSelecionadas);

      if (turmasError) {
        throw turmasError;
      }

      if (
        !turmasBanco ||
        turmasBanco.length !== turmasSelecionadas.length
      ) {
        const encontradas =
          turmasBanco?.map((turma) => turma.nome) || [];

        const faltantes = turmasSelecionadas.filter(
          (turma) => !encontradas.includes(turma)
        );

        throw new Error(
          `As seguintes turmas não foram encontradas no banco: ${faltantes.join(
            ", "
          )}`
        );
      }

      const { data: disciplinasBanco, error: disciplinasError } =
        await supabase
          .from("disciplinas")
          .select("id, nome")
          .in("nome", disciplinasSelecionadas);

      if (disciplinasError) {
        throw disciplinasError;
      }

      if (
        !disciplinasBanco ||
        disciplinasBanco.length !== disciplinasSelecionadas.length
      ) {
        const encontradas =
          disciplinasBanco?.map((disciplina) => disciplina.nome) || [];

        const faltantes = disciplinasSelecionadas.filter(
          (disciplina) => !encontradas.includes(disciplina)
        );

        throw new Error(
          `As seguintes matérias não foram encontradas no banco: ${faltantes.join(
            ", "
          )}`
        );
      }

      const relacionamentosTurmas = turmasBanco.map((turma) => ({
        professor_id: professor.id,
        turma_id: turma.id,
      }));

      const { error: professorTurmaError } =
        await supabase
          .from("professor_turma")
          .upsert(relacionamentosTurmas, {
            onConflict: "professor_id,turma_id",
          });

      if (professorTurmaError) {
        throw professorTurmaError;
      }

      const relacionamentosDisciplinas = disciplinasBanco.map(
        (disciplina) => ({
          professor_id: professor.id,
          disciplina_id: disciplina.id,
        })
      );

      const { error: professorDisciplinaError } =
        await supabase
          .from("professor_disciplina")
          .upsert(relacionamentosDisciplinas, {
            onConflict: "professor_id,disciplina_id",
          });

      if (professorDisciplinaError) {
        throw professorDisciplinaError;
      }

      localStorage.setItem(
        "professor",
        JSON.stringify({
          id: professor.id,
          auth_user_id: usuario.id,
          nome: nomeLimpo,
          email: emailLimpo,
          turmas: turmasSelecionadas,
          disciplinas: disciplinasSelecionadas,
        })
      );

      localStorage.setItem(
        `turmas_${usuario.id}`,
        JSON.stringify(turmasSelecionadas)
      );

      localStorage.setItem(
        `disciplinas_${usuario.id}`,
        JSON.stringify(disciplinasSelecionadas)
      );

      setSucesso("Conta criada com sucesso!");

      setTimeout(() => {
        navigate("/home");
      }, 700);
    } catch (error) {
      console.error("Erro completo no cadastro:", error);

      let mensagemErro =
        error?.message ||
        "Não foi possível realizar o cadastro.";

      if (
        mensagemErro.toLowerCase().includes("duplicate") ||
        mensagemErro.toLowerCase().includes("already registered")
      ) {
        mensagemErro = "Este e-mail já está cadastrado.";
      }

      setErro(mensagemErro);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <main className="cadastro-page">

      <div className="cadastro-background cadastro-background-one" />
      <div className="cadastro-background cadastro-background-two" />

      <div className="cadastro-container">

        <header className="cadastro-header">

          <Link to="/" className="cadastro-logo-link">
            <img
              src={logo}
              alt="Chronos"
              className="cadastro-logo"
            />
          </Link>

          <div className="cadastro-header-text">
            <span>CHRONOS</span>
            <small>GESTÃO DE LABORATÓRIOS</small>
          </div>

        </header>

        <section className="cadastro-intro">

          <span className="cadastro-eyebrow">
            CONFIGURAÇÃO DE PROFESSOR
          </span>

          <h1>Crie sua conta</h1>

          <p>
            Configure seu perfil para começar a gerenciar
            suas aulas e reservas.
          </p>

        </section>

        <form
          className="cadastro-form"
          onSubmit={cadastrar}
        >

          <section className="cadastro-section">

            <div className="cadastro-section-heading">

              <span className="cadastro-number">
                01
              </span>

              <div>
                <h2>Seus dados</h2>

                <p>
                  Informações básicas da sua conta.
                </p>
              </div>

            </div>

            <div className="cadastro-fields">

              <div className="cadastro-field cadastro-field-full">
                <label htmlFor="nome">
                  Nome completo
                </label>

                <input
                  id="nome"
                  type="text"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Digite seu nome completo"
                  autoComplete="name"
                />
              </div>

              <div className="cadastro-field cadastro-field-full">
                <label htmlFor="email">
                  E-mail
                </label>

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seuemail@escola.com"
                  autoComplete="email"
                />
              </div>

              <div className="cadastro-field">
                <label htmlFor="senha">
                  Senha
                </label>

                <input
                  id="senha"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                />
              </div>

              <div className="cadastro-field">
                <label htmlFor="confirmarSenha">
                  Confirmar senha
                </label>

                <input
                  id="confirmarSenha"
                  type="password"
                  value={confirmarSenha}
                  onChange={(e) =>
                    setConfirmarSenha(e.target.value)
                  }
                  placeholder="Digite novamente"
                  autoComplete="new-password"
                />
              </div>

            </div>

          </section>

          <section className="cadastro-section">

            <button
              type="button"
              className={`cadastro-accordion ${
                turmasAbertas ? "open" : ""
              }`}
              onClick={() =>
                setTurmasAbertas((valor) => !valor)
              }
            >
              <div className="cadastro-accordion-left">

                <span className="cadastro-number">
                  02
                </span>

                <div>
                  <h2>Suas turmas</h2>

                  <p>
                    {turmasSelecionadas.length === 0
                      ? "Selecione as turmas que você leciona"
                      : `${turmasSelecionadas.length} turma${
                          turmasSelecionadas.length > 1
                            ? "s"
                            : ""
                        } selecionada${
                          turmasSelecionadas.length > 1
                            ? "s"
                            : ""
                        }`}
                  </p>
                </div>

              </div>

              <span className="accordion-arrow">
                ↓
              </span>

            </button>

            {turmasAbertas && (
              <div className="cadastro-dropdown-content">

                <div className="selection-counter">
                  <span>Turmas disponíveis</span>

                  <strong>
                    {turmasSelecionadas.length} selecionada
                    {turmasSelecionadas.length !== 1
                      ? "s"
                      : ""}
                  </strong>
                </div>

                <div className="turmas-grid">

                  {turmas.map((turma) => {
                    const selecionada =
                      turmasSelecionadas.includes(turma);

                    return (
                      <label
                        key={turma}
                        className={`turma-option ${
                          selecionada ? "selected" : ""
                        }`}
                      >

                        <input
                          type="checkbox"
                          checked={selecionada}
                          onChange={() =>
                            alternarTurma(turma)
                          }
                        />

                        <span className="custom-checkbox">
                          {selecionada ? "✓" : ""}
                        </span>

                        <span>{turma}</span>

                      </label>
                    );
                  })}

                </div>

              </div>
            )}

          </section>

          <section className="cadastro-section">

            <button
              type="button"
              className={`cadastro-accordion ${
                disciplinasAbertas ? "open" : ""
              }`}
              onClick={() =>
                setDisciplinasAbertas((valor) => !valor)
              }
            >

              <div className="cadastro-accordion-left">

                <span className="cadastro-number">
                  03
                </span>

                <div>
                  <h2>Suas matérias</h2>

                  <p>
                    {disciplinasSelecionadas.length === 0
                      ? "Selecione as matérias que você leciona"
                      : `${disciplinasSelecionadas.length} matéria${
                          disciplinasSelecionadas.length > 1
                            ? "s"
                            : ""
                        } selecionada${
                          disciplinasSelecionadas.length > 1
                            ? "s"
                            : ""
                        }`}
                  </p>
                </div>

              </div>

              <span className="accordion-arrow">
                ↓
              </span>

            </button>

            {disciplinasAbertas && (
              <div className="cadastro-dropdown-content">

                <div className="priority-notice">

                  <span>★</span>

                  <div>
                    <strong>Matérias em destaque</strong>

                    <p>
                      Literatura, Inglês e Português aparecem
                      primeiro.
                    </p>
                  </div>

                </div>

                <div className="selection-counter">
                  <span>Matérias disponíveis</span>

                  <strong>
                    {disciplinasSelecionadas.length} selecionada
                    {disciplinasSelecionadas.length !== 1
                      ? "s"
                      : ""}
                  </strong>
                </div>

                <div className="disciplinas-grid">

                  {disciplinas.map((disciplina) => {
                    const selecionada =
                      disciplinasSelecionadas.includes(
                        disciplina.nome
                      );

                    return (
                      <label
                        key={disciplina.nome}
                        className={`disciplina-option ${
                          selecionada ? "selected" : ""
                        } ${
                          disciplina.prioridade
                            ? "priority"
                            : ""
                        }`}
                      >

                        <input
                          type="checkbox"
                          checked={selecionada}
                          onChange={() =>
                            alternarDisciplina(
                              disciplina.nome
                            )
                          }
                        />

                        <span className="custom-checkbox">
                          {selecionada ? "✓" : ""}
                        </span>

                        <div className="disciplina-info">

                          {disciplina.prioridade && (
                            <small>
                              ★ PRIORIDADE
                            </small>
                          )}

                          <span>
                            {disciplina.nome}
                          </span>

                        </div>

                      </label>
                    );
                  })}

                </div>

              </div>
            )}

          </section>

          {erro && (
            <div className="cadastro-alert cadastro-alert-error">
              <span>!</span>
              <p>{erro}</p>
            </div>
          )}

          {sucesso && (
            <div className="cadastro-alert cadastro-alert-success">
              <span>✓</span>
              <p>{sucesso}</p>
            </div>
          )}

          <div className="cadastro-submit-area">

            <button
              type="submit"
              className="cadastro-submit"
              disabled={carregando}
            >
              {carregando ? (
                <>
                  <span className="button-spinner" />
                  Criando sua conta...
                </>
              ) : (
                <>
                  Criar minha conta
                  <span>→</span>
                </>
              )}
            </button>

            <p>
              Já possui uma conta?{" "}
              <Link to="/">
                Fazer login
              </Link>
            </p>

          </div>

        </form>

        <footer className="cadastro-footer">
          <strong>Chronos</strong>
          <span>Gestão inteligente de laboratórios</span>
          <span>© 2026</span>
        </footer>

      </div>

    </main>
  );
}

export default Cadastro;