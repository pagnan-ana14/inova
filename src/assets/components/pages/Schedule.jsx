import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";

function Schedule() {
  const navigate = useNavigate();

  const [professor, setProfessor] = useState(null);

  const [opcoes, setOpcoes] = useState([]);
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

      /*
       * ============================================================
       * 1. USUÁRIO LOGADO
       * ============================================================
       */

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

      /*
       * ============================================================
       * 2. PROFESSOR
       * ============================================================
       */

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

      /*
       * ============================================================
       * 3. LABORATÓRIOS
       * ============================================================
       */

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

      /*
       * ============================================================
       * 4. RELACIONAMENTOS PROFESSOR -> TURMA -> DISCIPLINA
       *
       * IMPORTANTE:
       * Não fazemos mais:
       *
       * turmas (...)
       * disciplinas (...)
       *
       * diretamente no select.
       *
       * Buscamos cada tabela separadamente para evitar problemas
       * com relacionamentos do Supabase.
       * ============================================================
       */

      const {
        data: professorTurmasData,
        error: professorTurmasError,
      } = await supabase
        .from("professor_turma")
        .select(`
          id,
          professor_id,
          turma_id,
          disciplina_id
        `)
        .eq("professor_id", professorData.id);

      if (professorTurmasError) {
        throw professorTurmasError;
      }

      const registros = professorTurmasData || [];

      /*
       * ============================================================
       * 5. PEGAR IDS DAS TURMAS
       * ============================================================
       */

      const turmaIds = [
        ...new Set(
          registros
            .map((item) => item.turma_id)
            .filter(Boolean)
        ),
      ];

      /*
       * ============================================================
       * 6. PEGAR IDS DAS DISCIPLINAS
       * ============================================================
       */

      const disciplinaIds = [
        ...new Set(
          registros
            .map((item) => item.disciplina_id)
            .filter(Boolean)
        ),
      ];

      /*
       * ============================================================
       * 7. BUSCAR TURMAS
       * ============================================================
       */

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

      /*
       * ============================================================
       * 8. BUSCAR DISCIPLINAS
       * ============================================================
       */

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

      /*
       * ============================================================
       * 9. CRIAR MAPAS PARA FACILITAR O ACESSO
       * ============================================================
       */

      const turmasMap = new Map(
        turmasData.map((item) => [
          String(item.id),
          item,
        ])
      );

      const disciplinasMap = new Map(
        disciplinasData.map((item) => [
          String(item.id),
          item,
        ])
      );

      /*
       * ============================================================
       * 10. MONTAR AS OPÇÕES FINAIS
       * ============================================================
       */

      const opcoesMontadas = registros
        .map((item) => ({
          ...item,

          turmaObjeto:
            turmasMap.get(String(item.turma_id)) || null,

          disciplinaObjeto:
            disciplinasMap.get(String(item.disciplina_id)) || null,
        }))
        .filter(
          (item) =>
            item.turmaObjeto &&
            item.disciplinaObjeto
        );

      console.log(
        "Professor:",
        professorData
      );

      console.log(
        "Professor/Turma:",
        registros
      );

      console.log(
        "Turmas:",
        turmasData
      );

      console.log(
        "Disciplinas:",
        disciplinasData
      );

      console.log(
        "Opções finais:",
        opcoesMontadas
      );

      setOpcoes(opcoesMontadas);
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

  /*
   * ================================================================
   * TURMAS DISPONÍVEIS
   * ================================================================
   */

  const turmasDisponiveis = [
    ...new Map(
      opcoes
        .filter((item) => item.turmaObjeto)
        .map((item) => [
          String(item.turma_id),
          item.turmaObjeto,
        ])
    ).values(),
  ].sort((a, b) =>
    a.nome.localeCompare(
      b.nome,
      "pt-BR"
    )
  );

  /*
   * ================================================================
   * DISCIPLINAS DISPONÍVEIS PARA A TURMA SELECIONADA
   * ================================================================
   */

  const disciplinasDisponiveis = [
    ...new Map(
      opcoes
        .filter(
          (item) =>
            String(item.turma_id) ===
              String(turma) &&
            item.disciplinaObjeto
        )
        .map((item) => [
          String(item.disciplina_id),
          item.disciplinaObjeto,
        ])
    ).values(),
  ].sort((a, b) => {
    const prioridadeA =
      Number(a.prioridade) || 0;

    const prioridadeB =
      Number(b.prioridade) || 0;

    if (
      prioridadeB !==
      prioridadeA
    ) {
      return (
        prioridadeB -
        prioridadeA
      );
    }

    return a.nome.localeCompare(
      b.nome,
      "pt-BR"
    );
  });

  /*
   * ================================================================
   * SELECIONAR TURMA
   * ================================================================
   */

  function selecionarTurma(valor) {
    setTurma(valor);

    /*
     * Sempre limpa a disciplina quando
     * a turma muda.
     */
    setDisciplina("");

    setMensagem("");
    setErro("");
  }

  /*
   * ================================================================
   * RESERVAR LABORATÓRIO
   * ================================================================
   */

  async function reservar(e) {
    e.preventDefault();

    setMensagem("");
    setErro("");

    /*
     * VALIDAÇÃO
     */

    if (
      !laboratorio ||
      !data ||
      !horario ||
      !turma ||
      !disciplina
    ) {
      setErro(
        "Preencha todos os campos."
      );
      return;
    }

    if (!professor) {
      setErro(
        "Professor não encontrado."
      );
      return;
    }

    /*
     * HORÁRIO
     */

    const horarioSelecionado =
      horarios.find(
        (item) =>
          item.nome === horario
      );

    if (!horarioSelecionado) {
      setErro(
        "Horário inválido."
      );
      return;
    }

    /*
     * CONFIRMA SE A TURMA + DISCIPLINA
     * PERTENCE AO PROFESSOR
     */

    const possuiPermissao =
      opcoes.some(
        (item) =>
          String(item.turma_id) ===
            String(turma) &&
          String(item.disciplina_id) ===
            String(disciplina)
      );

    if (!possuiPermissao) {
      setErro(
        "Esta disciplina não está cadastrada para esta turma."
      );
      return;
    }

    try {
      setReservando(true);

      /*
       * ============================================================
       * VERIFICAR CONFLITO
       *
       * Mesmo laboratório
       * + mesma data
       * + mesmo horário
       *
       * Não importa qual professor seja.
       * ============================================================
       */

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

      /*
       * ============================================================
       * CRIAR RESERVA
       * ============================================================
       */

      const {
        error: reservaError,
      } = await supabase
        .from("reservas")
        .insert({
          professor_id:
            professor.id,

          laboratorio_id:
            laboratorio,

          turma_id:
            turma,

          disciplina_id:
            disciplina,

          data:
            data,

          horario_inicio:
            horarioSelecionado.inicio,

          horario_fim:
            horarioSelecionado.fim,

          status:
            "Reservado",

          lembrete_enviado:
            false,
        });

      if (reservaError) {
        /*
         * Se o banco possuir uma constraint
         * UNIQUE para laboratório/data/horário,
         * também tratamos o conflito aqui.
         */

        if (
          reservaError.code ===
          "23505"
        ) {
          setErro(
            "Este laboratório acabou de ser reservado por outra pessoa para este dia e horário."
          );
          return;
        }

        throw reservaError;
      }

      /*
       * ============================================================
       * PEGAR NOMES PARA A MENSAGEM
       * ============================================================
       */

      const laboratorioSelecionado =
        laboratorios.find(
          (item) =>
            String(item.id) ===
            String(laboratorio)
        );

      const turmaSelecionada =
        turmasDisponiveis.find(
          (item) =>
            String(item.id) ===
            String(turma)
        );

      const disciplinaSelecionada =
        disciplinasDisponiveis.find(
          (item) =>
            String(item.id) ===
            String(disciplina)
        );

      /*
       * ============================================================
       * SUCESSO
       * ============================================================
       */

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

      /*
       * LIMPAR FORMULÁRIO
       */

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

  /*
   * ================================================================
   * CARREGANDO
   * ================================================================
   */

  if (carregando) {
    return (
      <div className="schedule-page">
        <div className="schedule-container">
          <section className="reservation-card">

            <h2>
              Carregando...
            </h2>

            <p>
              Estamos preparando seus
              laboratórios, turmas e
              disciplinas.
            </p>

          </section>
        </div>
      </div>
    );
  }

  /*
   * ================================================================
   * PÁGINA
   * ================================================================
   */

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

        {/* ERRO */}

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

        {/* SUCESSO */}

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

                {turmasDisponiveis.map(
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
                disabled={!turma}
              >

                <option value="">
                  {!turma
                    ? "Primeiro selecione uma turma"
                    : disciplinasDisponiveis.length ===
                      0
                    ? "Nenhuma disciplina cadastrada"
                    : "Selecione uma disciplina"}
                </option>

                {disciplinasDisponiveis.map(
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

              {turma &&
                disciplinasDisponiveis.length ===
                  0 && (
                  <small
                    style={{
                      display:
                        "block",
                      marginTop:
                        "6px",
                      color:
                        "#b42318",
                    }}
                  >
                    Não existe disciplina
                    vinculada a esta turma
                    para este professor.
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
                disciplinasDisponiveis.length ===
                  0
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

            {laboratorios.length ===
              0 ? (
              <div
                className="laboratory-card"
              >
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