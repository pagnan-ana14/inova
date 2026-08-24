import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";

function Schedule() {
  const navigate = useNavigate();

  const [professor, setProfessor] = useState(null);
  const [turmas, setTurmas] = useState([]);
  const [disciplinas, setDisciplinas] = useState([]);
  const [laboratorios, setLaboratorios] = useState([]);

  const [laboratorio, setLaboratorio] = useState("");
  const [data, setData] = useState("");
  const [horario, setHorario] = useState("");
  const [turma, setTurma] = useState("");
  const [disciplina, setDisciplina] = useState("");

  const [carregando, setCarregando] = useState(true);
  const [reservando, setReservando] = useState(false);

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  const horarios = [
    {
      nome: "1º horário - 07:00 às 07:50",
      inicio: "07:00",
      fim: "07:50",
    },
    {
      nome: "2º horário - 07:50 às 08:40",
      inicio: "07:50",
      fim: "08:40",
    },
    {
      nome: "3º horário - 08:40 às 09:30",
      inicio: "08:40",
      fim: "09:30",
    },
    {
      nome: "4º horário - 09:50 às 10:40",
      inicio: "09:50",
      fim: "10:40",
    },
    {
      nome: "5º horário - 10:40 às 11:30",
      inicio: "10:40",
      fim: "11:30",
    },
    {
      nome: "6º horário - 11:30 às 12:20",
      inicio: "11:30",
      fim: "12:20",
    },
  ];

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro("");

      // ============================================================
      // 1. USUÁRIO LOGADO
      // ============================================================

      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) {
        throw authError;
      }

      if (!user) {
        navigate("/");
        return;
      }

      // ============================================================
      // 2. PROFESSOR
      // ============================================================

      const {
        data: professorData,
        error: professorError,
      } = await supabase
        .from("professores")
        .select("*")
        .eq("auth_user_id", user.id)
        .single();

      if (professorError) {
        throw professorError;
      }

      setProfessor(professorData);

      // ============================================================
      // 3. LABORATÓRIOS
      // ============================================================

      const {
        data: laboratoriosData,
        error: laboratoriosError,
      } = await supabase
        .from("laboratorios")
        .select("*")
        .order("id");

      if (laboratoriosError) {
        throw laboratoriosError;
      }

      setLaboratorios(laboratoriosData || []);

      // ============================================================
      // 4. TURMAS DO PROFESSOR
      //
      // professor_turma serve somente para descobrir
      // quais turmas pertencem ao professor.
      //
      // disciplina_id NÃO é usado aqui.
      // ============================================================

      const {
        data: professorTurmasData,
        error: professorTurmasError,
      } = await supabase
        .from("professor_turma")
        .select("turma_id")
        .eq("professor_id", professorData.id);

      if (professorTurmasError) {
        throw professorTurmasError;
      }

      const turmaIds = [
        ...new Set(
          (professorTurmasData || [])
            .map((item) => item.turma_id)
            .filter(Boolean)
        ),
      ];

      let turmasData = [];

      if (turmaIds.length > 0) {
        const {
          data,
          error,
        } = await supabase
          .from("turmas")
          .select("id, nome")
          .in("id", turmaIds);

        if (error) {
          throw error;
        }

        turmasData = data || [];
      }

      turmasData.sort((a, b) =>
        String(a.nome).localeCompare(
          String(b.nome),
          "pt-BR",
          { numeric: true }
        )
      );

      setTurmas(turmasData);

      // ============================================================
      // 5. DISCIPLINAS DO PROFESSOR
      //
      // professor_disciplina é independente da turma.
      //
      // Isso permite:
      //
      // 3º B + Matemática
      // 3º B + Português
      // 3º B + Banco de Dados
      //
      // por exemplo.
      // ============================================================

      const {
        data: professorDisciplinasData,
        error: professorDisciplinasError,
      } = await supabase
        .from("professor_disciplina")
        .select("disciplina_id")
        .eq("professor_id", professorData.id);

      if (professorDisciplinasError) {
        throw professorDisciplinasError;
      }

      const disciplinaIds = [
        ...new Set(
          (professorDisciplinasData || [])
            .map((item) => item.disciplina_id)
            .filter(Boolean)
        ),
      ];

      let disciplinasData = [];

      if (disciplinaIds.length > 0) {
        const {
          data,
          error,
        } = await supabase
          .from("disciplinas")
          .select("id, nome, prioridade")
          .in("id", disciplinaIds);

        if (error) {
          throw error;
        }

        disciplinasData = data || [];
      }

      disciplinasData.sort((a, b) => {
        const prioridadeA =
          Number(a.prioridade) || 0;

        const prioridadeB =
          Number(b.prioridade) || 0;

        if (prioridadeB !== prioridadeA) {
          return prioridadeB - prioridadeA;
        }

        return String(a.nome).localeCompare(
          String(b.nome),
          "pt-BR"
        );
      });

      setDisciplinas(disciplinasData);

      // ============================================================
      // LOGS PARA CONFERÊNCIA
      // ============================================================

      console.log("Professor:", professorData);
      console.log("Turmas:", turmasData);
      console.log("Disciplinas:", disciplinasData);
      console.log(
        "Laboratórios:",
        laboratoriosData || []
      );
    } catch (error) {
      console.error(
        "Erro ao carregar dados:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível carregar os dados da reserva."
      );
    } finally {
      setCarregando(false);
    }
  }

  // ================================================================
  // SELECIONAR TURMA
  // ================================================================

  function selecionarTurma(valor) {
    setTurma(valor);

    // IMPORTANTE:
    // A disciplina NÃO é apagada por causa da turma.
    // Ela é independente da turma.

    setMensagem("");
    setErro("");
  }

  // ================================================================
  // RESERVAR
  // ================================================================

  async function reservar(e) {
    e.preventDefault();

    setMensagem("");
    setErro("");

    // ============================================================
    // VALIDAÇÃO
    // ============================================================

    if (
      !laboratorio ||
      !data ||
      !horario ||
      !turma ||
      !disciplina
    ) {
      setErro("Preencha todos os campos.");
      return;
    }

    if (!professor) {
      setErro("Professor não encontrado.");
      return;
    }

    // ============================================================
    // VALIDAR HORÁRIO
    // ============================================================

    const horarioSelecionado = horarios.find(
      (item) => item.nome === horario
    );

    if (!horarioSelecionado) {
      setErro("Horário inválido.");
      return;
    }

    // ============================================================
    // CONFIRMAR QUE A TURMA PERTENCE AO PROFESSOR
    // ============================================================

    const turmaPermitida = turmas.some(
      (item) =>
        String(item.id) === String(turma)
    );

    if (!turmaPermitida) {
      setErro(
        "Esta turma não está cadastrada para este professor."
      );
      return;
    }

    // ============================================================
    // CONFIRMAR QUE A DISCIPLINA PERTENCE AO PROFESSOR
    // ============================================================

    const disciplinaPermitida = disciplinas.some(
      (item) =>
        String(item.id) === String(disciplina)
    );

    if (!disciplinaPermitida) {
      setErro(
        "Esta disciplina não está cadastrada para este professor."
      );
      return;
    }

    try {
      setReservando(true);

      // ==========================================================
      // VERIFICAR RESERVA EXISTENTE
      //
      // REGRA:
      //
      // mesmo laboratório
      // + mesma data
      // + mesmo horário
      //
      // NÃO PODE existir outra reserva.
      //
      // Isso vale para qualquer professor.
      // ==========================================================

      const {
        data: reservasExistentes,
        error: verificarError,
      } = await supabase
        .from("reservas")
        .select("id")
        .eq(
          "laboratorio_id",
          laboratorio
        )
        .eq("data", data)
        .eq(
          "horario_inicio",
          horarioSelecionado.inicio
        )
        .eq(
          "horario_fim",
          horarioSelecionado.fim
        )
        .limit(1);

      if (verificarError) {
        throw verificarError;
      }

      if (
        reservasExistentes &&
        reservasExistentes.length > 0
      ) {
        setErro(
          "Este laboratório já está reservado neste dia e horário."
        );
        return;
      }

      // ==========================================================
      // CRIAR RESERVA
      // ==========================================================

      const {
        error: reservaError,
      } = await supabase
        .from("reservas")
        .insert({
          professor_id: professor.id,
          laboratorio_id: laboratorio,
          turma_id: turma,
          disciplina_id: disciplina,
          data: data,
          horario_inicio:
            horarioSelecionado.inicio,
          horario_fim:
            horarioSelecionado.fim,
          status: "Reservado",
          lembrete_enviado: false,
        });

      // ==========================================================
      // TRATAR CONFLITO DO BANCO
      // ==========================================================

      if (reservaError) {
        if (reservaError.code === "23505") {
          setErro(
            "Este laboratório acabou de ser reservado por outro professor para este dia e horário."
          );
          return;
        }

        throw reservaError;
      }

      // ==========================================================
      // PEGAR NOMES
      // ==========================================================

      const laboratorioSelecionado =
        laboratorios.find(
          (item) =>
            String(item.id) ===
            String(laboratorio)
        );

      const turmaSelecionada =
        turmas.find(
          (item) =>
            String(item.id) ===
            String(turma)
        );

      const disciplinaSelecionada =
        disciplinas.find(
          (item) =>
            String(item.id) ===
            String(disciplina)
        );

      // ==========================================================
      // MENSAGEM DE SUCESSO
      // ==========================================================

      setMensagem(
        `Reserva realizada com sucesso! ${
          laboratorioSelecionado?.nome ||
          "Laboratório"
        } • ${
          turmaSelecionada?.nome ||
          "Turma"
        } • ${
          disciplinaSelecionada?.nome ||
          "Disciplina"
        } • ${data} • ${
          horarioSelecionado.nome
        }`
      );

      // ==========================================================
      // LIMPAR FORMULÁRIO
      // ==========================================================

      setLaboratorio("");
      setData("");
      setHorario("");
      setTurma("");
      setDisciplina("");
    } catch (error) {
      console.error(
        "Erro ao realizar reserva:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível realizar a reserva."
      );
    } finally {
      setReservando(false);
    }
  }

  // ================================================================
  // CARREGANDO
  // ================================================================

  if (carregando) {
    return (
      <div className="schedule-page">
        <div className="schedule-container">
          <section className="reservation-card">
            <h2>Carregando...</h2>

            <p>
              Estamos preparando seus
              laboratórios, turmas e disciplinas.
            </p>
          </section>
        </div>
      </div>
    );
  }

  // ================================================================
  // PÁGINA
  // ================================================================

  return (
    <div className="schedule-page">

      <header className="schedule-header">

        <div>

          <Link
            to="/home"
            className="back-link"
          >
            ← Dashboard
          </Link>

          <h1>
            Reserva de laboratório
          </h1>

          <p>
            Escolha a turma, disciplina,
            laboratório, data e horário.
          </p>

        </div>

      </header>

      <main className="schedule-container">

        {/* ========================================================
            ERRO
        ========================================================= */}

        {erro && (
          <div
            className="reservation-message"
            style={{
              color: "#b42318",
              background: "#fef3f2",
              border:
                "1px solid #fecdca",
              marginBottom: "20px",
            }}
          >
            {erro}
          </div>
        )}

        {/* ========================================================
            SUCESSO
        ========================================================= */}

        {mensagem && (
          <div
            className="reservation-message"
            style={{
              color: "#067647",
              background: "#ecfdf3",
              border:
                "1px solid #abefc6",
              marginBottom: "20px",
            }}
          >
            {mensagem}
          </div>
        )}

        {/* ========================================================
            FORMULÁRIO
        ========================================================= */}

        <section className="reservation-card">

          <h2>
            Nova reserva
          </h2>

          <p>
            Professor:{" "}
            <strong>
              {professor?.nome ||
                "Professor"}
            </strong>
          </p>

          <form onSubmit={reservar}>

            {/* ====================================================
                TURMA
            ==================================================== */}

            <div className="form-group">

              <label htmlFor="turma">
                Turma
              </label>

              <select
                id="turma"
                value={turma}
                onChange={(e) =>
                  selecionarTurma(
                    e.target.value
                  )
                }
              >

                <option value="">
                  Selecione uma turma
                </option>

                {turmas.map(
                  (item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {item.nome}
                    </option>
                  )
                )}

              </select>

              {turmas.length === 0 && (
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    color: "#b42318",
                  }}
                >
                  Nenhuma turma cadastrada
                  para este professor.
                </small>
              )}

            </div>

            {/* ====================================================
                DISCIPLINA
            ==================================================== */}

            <div className="form-group">

              <label htmlFor="disciplina">
                Disciplina
              </label>

              <select
                id="disciplina"
                value={disciplina}
                onChange={(e) =>
                  setDisciplina(
                    e.target.value
                  )
                }
              >

                <option value="">
                  Selecione uma disciplina
                </option>

                {disciplinas.map(
                  (item) => (
                    <option
                      key={item.id}
                      value={item.id}
                    >
                      {Number(
                        item.prioridade
                      ) > 0
                        ? `★ ${item.nome}`
                        : item.nome}
                    </option>
                  )
                )}

              </select>

              {disciplinas.length ===
                0 && (
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    color: "#b42318",
                  }}
                >
                  Nenhuma disciplina
                  cadastrada para este
                  professor.
                </small>
              )}

            </div>

            {/* ====================================================
                LABORATÓRIO
            ==================================================== */}

            <div className="form-group">

              <label htmlFor="laboratorio">
                Laboratório
              </label>

              <select
                id="laboratorio"
                value={laboratorio}
                onChange={(e) =>
                  setLaboratorio(
                    e.target.value
                  )
                }
              >

                <option value="">
                  Selecione um laboratório
                </option>

                {laboratorios.map(
                  (lab) => (
                    <option
                      key={lab.id}
                      value={lab.id}
                    >
                      {lab.nome}

                      {lab.descricao
                        ? ` — ${lab.descricao}`
                        : ""}
                    </option>
                  )
                )}

              </select>

              {laboratorios.length ===
                0 && (
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    color: "#b42318",
                  }}
                >
                  Nenhum laboratório
                  cadastrado.
                </small>
              )}

            </div>

            {/* ====================================================
                DATA
            ==================================================== */}

            <div className="form-group">

              <label htmlFor="data">
                Data
              </label>

              <input
                id="data"
                type="date"
                value={data}
                min={
                  new Date()
                    .toISOString()
                    .split("T")[0]
                }
                onChange={(e) =>
                  setData(
                    e.target.value
                  )
                }
              />

            </div>

            {/* ====================================================
                HORÁRIO
            ==================================================== */}

            <div className="form-group">

              <label htmlFor="horario">
                Horário
              </label>

              <select
                id="horario"
                value={horario}
                onChange={(e) =>
                  setHorario(
                    e.target.value
                  )
                }
              >

                <option value="">
                  Selecione um horário
                </option>

                {horarios.map(
                  (item) => (
                    <option
                      key={item.nome}
                      value={item.nome}
                    >
                      {item.nome}
                    </option>
                  )
                )}

              </select>

            </div>

            {/* ====================================================
                BOTÃO
            ==================================================== */}

            <button
              type="submit"
              className="reservation-button"
              disabled={
                reservando ||
                turmas.length === 0 ||
                disciplinas.length === 0 ||
                laboratorios.length === 0
              }
            >
              {reservando
                ? "Reservando..."
                : "Reservar laboratório"}
            </button>

          </form>

        </section>

        {/* ========================================================
            LABORATÓRIOS
        ========================================================= */}

        <section className="laboratories-section">

          <h2>
            Laboratórios disponíveis
          </h2>

          <p
            style={{
              color: "#667482",
              marginBottom: "20px",
            }}
          >
            Consulte os espaços disponíveis
            para suas aulas.
          </p>

          <div className="laboratories-grid">

            {laboratorios.length === 0 ? (
              <div className="laboratory-card">
                <p>
                  Nenhum laboratório
                  cadastrado.
                </p>
              </div>
            ) : (
              laboratorios.map(
                (lab, index) => (
                  <div
                    className="laboratory-card"
                    key={lab.id}
                  >

                    <span className="laboratory-number">
                      {index + 1}
                    </span>

                    <div>

                      <h3>
                        {lab.nome}
                      </h3>

                      <p>
                        {lab.descricao ||
                          "Laboratório disponível para reservas."}
                      </p>

                    </div>

                  </div>
                )
              )
            )}

          </div>

        </section>

      </main>

    </div>
  );
}

export default Schedule;