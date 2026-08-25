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

  const [mostrarLembretes, setMostrarLembretes] = useState(false);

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

      // =====================================================
      // PROFESSOR
      // =====================================================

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

      // =====================================================
      // LABORATÓRIOS
      // =====================================================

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

      // =====================================================
      // TURMAS DO PROFESSOR
      // =====================================================

      const {
        data: professorTurmasData,
        error: professorTurmasError,
      } = await supabase
        .from("professor_turma")
        .select(`
          id,
          professor_id,
          turma_id,
          turmas (
            id,
            nome
          )
        `)
        .eq("professor_id", professorData.id);

      if (professorTurmasError) {
        throw professorTurmasError;
      }

      const turmasUnicas = [
        ...new Map(
          (professorTurmasData || [])
            .filter((item) => item.turmas)
            .map((item) => [item.turmas.id, item.turmas])
        ).values(),
      ].sort((a, b) => a.nome.localeCompare(b.nome));

      setTurmas(turmasUnicas);

      // =====================================================
      // DISCIPLINAS DO PROFESSOR
      //
      // A disciplina NÃO fica presa à turma.
      // O professor escolhe a turma e a disciplina
      // separadamente.
      // =====================================================

      const {
        data: professorDisciplinasData,
        error: professorDisciplinasError,
      } = await supabase
        .from("professor_disciplina")
        .select(`
          id,
          professor_id,
          disciplina_id,
          disciplinas (
            id,
            nome,
            prioridade
          )
        `)
        .eq("professor_id", professorData.id);

      if (professorDisciplinasError) {
        throw professorDisciplinasError;
      }

      const disciplinasUnicas = [
        ...new Map(
          (professorDisciplinasData || [])
            .filter((item) => item.disciplinas)
            .map((item) => [
              item.disciplinas.id,
              item.disciplinas,
            ])
        ).values(),
      ].sort((a, b) => {
        if ((b.prioridade || 0) !== (a.prioridade || 0)) {
          return (
            (b.prioridade || 0) -
            (a.prioridade || 0)
          );
        }

        return a.nome.localeCompare(b.nome);
      });

      setDisciplinas(disciplinasUnicas);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);

      setErro(
        error?.message ||
          "Não foi possível carregar os dados da reserva."
      );
    } finally {
      setCarregando(false);
    }
  }

  // =========================================================
  // SELECIONAR TURMA
  // =========================================================

  function selecionarTurma(valor) {
    setTurma(valor);
    setMensagem("");
    setErro("");
  }

  // =========================================================
  // RESERVAR
  // =========================================================

  async function reservar(e) {
    e.preventDefault();

    setMensagem("");
    setErro("");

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

    const horarioSelecionado = horarios.find(
      (item) => item.nome === horario
    );

    if (!horarioSelecionado) {
      setErro("Horário inválido.");
      return;
    }

    try {
      setReservando(true);

      // ===================================================
      // VERIFICA LABORATÓRIO
      // ===================================================

      const {
        data: reservaExistente,
        error: verificarError,
      } = await supabase
        .from("reservas")
        .select("id")
        .eq("laboratorio_id", laboratorio)
        .eq("data", data)
        .eq(
          "horario_inicio",
          horarioSelecionado.inicio
        )
        .eq(
          "horario_fim",
          horarioSelecionado.fim
        )
        .maybeSingle();

      if (verificarError) {
        throw verificarError;
      }

      if (reservaExistente) {
        setErro(
          "Este laboratório já está reservado neste dia e horário."
        );
        return;
      }

      // ===================================================
      // VERIFICA TURMA
      // ===================================================

      const {
        data: turmaPermitida,
        error: turmaPermissionError,
      } = await supabase
        .from("professor_turma")
        .select("id")
        .eq("professor_id", professor.id)
        .eq("turma_id", turma)
        .maybeSingle();

      if (turmaPermissionError) {
        throw turmaPermissionError;
      }

      if (!turmaPermitida) {
        setErro(
          "Esta turma não está cadastrada para este professor."
        );
        return;
      }

      // ===================================================
      // VERIFICA DISCIPLINA
      // ===================================================

      const {
        data: disciplinaPermitida,
        error: disciplinaPermissionError,
      } = await supabase
        .from("professor_disciplina")
        .select("id")
        .eq("professor_id", professor.id)
        .eq("disciplina_id", disciplina)
        .maybeSingle();

      if (disciplinaPermissionError) {
        throw disciplinaPermissionError;
      }

      if (!disciplinaPermitida) {
        setErro(
          "Esta disciplina não está cadastrada para este professor."
        );
        return;
      }

      // ===================================================
      // CRIA RESERVA
      // ===================================================

      const { error: reservaError } = await supabase
        .from("reservas")
        .insert({
          professor_id: professor.id,
          laboratorio_id: laboratorio,
          turma_id: turma,
          disciplina_id: disciplina,
          data: data,
          horario_inicio: horarioSelecionado.inicio,
          horario_fim: horarioSelecionado.fim,
          status: "Reservado",
          lembrete_enviado: false,
        });

      if (reservaError) {
        throw reservaError;
      }

      // ===================================================
      // DADOS PARA MENSAGEM
      // ===================================================

      const laboratorioSelecionado =
        laboratorios.find(
          (item) =>
            String(item.id) ===
            String(laboratorio)
        );

      const turmaSelecionada = turmas.find(
        (item) =>
          String(item.id) === String(turma)
      );

      const disciplinaSelecionada =
        disciplinas.find(
          (item) =>
            String(item.id) ===
            String(disciplina)
        );

      setMensagem(
        `Reserva realizada com sucesso! ${
          laboratorioSelecionado?.nome ||
          "Laboratório"
        } • ${
          turmaSelecionada?.nome || "Turma"
        } • ${
          disciplinaSelecionada?.nome ||
          "Disciplina"
        } • ${data} • ${horarioSelecionado.nome}`
      );

      // ===================================================
      // LIMPA FORMULÁRIO
      // ===================================================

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

  // =========================================================
  // CARREGANDO
  // =========================================================

  if (carregando) {
    return (
      <div className="schedule-page">
        <div className="schedule-container">
          <section className="reservation-card">
            <h2>Carregando...</h2>

            <p>
              Estamos preparando seus laboratórios,
              turmas e disciplinas.
            </p>
          </section>
        </div>
      </div>
    );
  }

  // =========================================================
  // PÁGINA
  // =========================================================

  return (
    <div className="schedule-page">

      {/* =====================================================
          CABEÇALHO
          ===================================================== */}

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

      {/* =====================================================
          CONTEÚDO
          ===================================================== */}

      <main className="schedule-container">

        {/* ===================================================
            ERRO
            =================================================== */}

        {erro && (
          <div
            className="reservation-message"
            style={{
              color: "#b42318",
              background: "#fef3f2",
              border: "1px solid #fecdca",
              marginBottom: "20px",
            }}
          >
            {erro}
          </div>
        )}

        {/* ===================================================
            SUCESSO
            =================================================== */}

        {mensagem && (
          <div
            className="reservation-message"
            style={{
              color: "#067647",
              background: "#ecfdf3",
              border: "1px solid #abefc6",
              marginBottom: "20px",
            }}
          >
            {mensagem}
          </div>
        )}

        {/* ===================================================
            FORMULÁRIO
            =================================================== */}

        <section className="reservation-card">

          <h2>
            Nova reserva
          </h2>

          <p>
            Professor:{" "}
            <strong>
              {professor?.nome}
            </strong>
          </p>

          <form onSubmit={reservar}>

            {/* TURMA */}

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

                {turmas.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* DISCIPLINA */}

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
                disabled={
                  disciplinas.length === 0
                }
              >
                <option value="">
                  {disciplinas.length === 0
                    ? "Nenhuma disciplina cadastrada"
                    : "Selecione uma disciplina"}
                </option>

                {disciplinas.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                  >
                    {item.prioridade > 0
                      ? `★ ${item.nome}`
                      : item.nome}
                  </option>
                ))}
              </select>

              {disciplinas.length === 0 && (
                <small
                  style={{
                    display: "block",
                    marginTop: "6px",
                    color: "#dc2626",
                  }}
                >
                  Nenhuma disciplina está
                  cadastrada para este professor.
                </small>
              )}
            </div>

            {/* LABORATÓRIO */}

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

                {laboratorios.map((lab) => (
                  <option
                    key={lab.id}
                    value={lab.id}
                  >
                    {lab.nome}
                    {lab.descricao
                      ? ` — ${lab.descricao}`
                      : ""}
                  </option>
                ))}
              </select>
            </div>

            {/* DATA */}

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

            {/* HORÁRIO */}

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

                {horarios.map((item) => (
                  <option
                    key={item.nome}
                    value={item.nome}
                  >
                    {item.nome}
                  </option>
                ))}
              </select>
            </div>

            {/* BOTÃO */}

            <button
              type="submit"
              className="reservation-button"
              disabled={reservando}
            >
              {reservando
                ? "Reservando..."
                : "Reservar laboratório"}
            </button>

          </form>
        </section>

        {/* ===================================================
            LEMBRETES TELEGRAM
            =================================================== */}

        <section className="telegram-reminder-section">

          <button
            type="button"
            className="telegram-reminder-card"
            onClick={() =>
              setMostrarLembretes(true)
            }
            aria-label="Abrir instruções para ativar lembretes do Telegram"
          >

            <div className="telegram-reminder-icon">
              🔔
            </div>

            <div className="telegram-reminder-content">
              <h2>
                Quer receber lembretes?
              </h2>

              <p>
                Ative as notificações das
                suas reservas pelo Telegram.
              </p>
            </div>

            <div className="telegram-reminder-arrow">
              →
            </div>

          </button>

        </section>

        {/* ===================================================
            MODAL
            =================================================== */}

        {mostrarLembretes && (
          <div
            className="telegram-modal-overlay"
            onMouseDown={(e) => {
              if (
                e.target === e.currentTarget
              ) {
                setMostrarLembretes(false);
              }
            }}
          >

            <div
              className="telegram-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="telegram-modal-title"
            >

              {/* CABEÇALHO */}

              <div className="telegram-modal-header">

                <div className="telegram-modal-title-area">

                  <div className="telegram-modal-icon">
                    🔔
                  </div>

                  <div>
                    <h2 id="telegram-modal-title">
                      Quer receber lembretes?
                    </h2>

                    <p>
                      Ative as notificações das
                      suas reservas pelo Telegram.
                    </p>
                  </div>

                </div>

                <button
                  type="button"
                  className="telegram-modal-close"
                  onClick={() =>
                    setMostrarLembretes(false)
                  }
                  aria-label="Fechar"
                >
                  ×
                </button>

              </div>

              {/* CORPO */}

              <div className="telegram-modal-body">

                {/* PASSO 1 */}

                <div className="telegram-step">

                  <div className="telegram-step-number">
                    1
                  </div>

                  <div className="telegram-step-content">

                    <h3>
                      Baixe o Telegram
                    </h3>

                    <p>
                      Baixe o aplicativo Telegram
                      no seu celular para receber
                      os avisos e lembretes.
                    </p>

                    <a
                      href="https://telegram.org/apps"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="telegram-action-button"
                    >
                      Baixar Telegram
                    </a>

                  </div>
                </div>

                {/* PASSO 2 */}

                <div className="telegram-step">

                  <div className="telegram-step-number">
                    2
                  </div>

                  <div className="telegram-step-content">

                    <h3>
                      Pesquise pelo bot
                    </h3>

                    <p>
                      Abra o Telegram e, na lupa
                      de pesquisa, procure por:
                    </p>

                    <div className="telegram-bot-name">
                      Cronos Avisos Bot
                    </div>

                  </div>
                </div>

                {/* PASSO 3 */}

                <div className="telegram-step">

                  <div className="telegram-step-number">
                    3
                  </div>

                  <div className="telegram-step-content">

                    <h3>
                      Inicie a conversa
                    </h3>

                    <p>
                      Abra o{" "}
                      <strong>
                        Cronos Avisos Bot
                      </strong>{" "}
                      e clique em{" "}
                      <strong>
                        “Iniciar”
                      </strong>{" "}
                      para começar a receber
                      suas notificações.
                    </p>

                  </div>
                </div>

                {/* NOTIFICAÇÕES */}

                <div className="telegram-notifications">

                  <div className="telegram-notifications-title">
                    <span>📢</span>

                    <h3>
                      O que você vai receber
                    </h3>
                  </div>

                  {/* RESERVA */}

                  <div className="telegram-notification-card">

                    <span className="telegram-notification-icon">
                      ⏰
                    </span>

                    <div>
                      <h4>
                        Lembrete de reserva
                      </h4>

                      <p>
                        Você receberá uma
                        notificação 1 hora antes
                        do horário da sua reserva
                        no laboratório.
                      </p>
                    </div>

                  </div>

                  {/* PRIORIDADE */}

                  <div className="telegram-notification-card">

                    <span className="telegram-notification-icon">
                      ⭐
                    </span>

                    <div>
                      <h4>
                        Professores com prioridade
                      </h4>

                      <p>
                        Professores que possuem
                        prioridade receberão o
                        lembrete referente à
                        abertura/período de
                        prioridade na sexta-feira,
                        às 18h.
                      </p>
                    </div>

                  </div>

                  {/* SEM PRIORIDADE */}

                  <div className="telegram-notification-card">

                    <span className="telegram-notification-icon">
                      📅
                    </span>

                    <div>
                      <h4>
                        Professores sem prioridade
                      </h4>

                      <p>
                        Professores que não possuem
                        prioridade receberão o
                        lembrete no domingo,
                        às 18h.
                      </p>
                    </div>

                  </div>

                </div>
              </div>

              {/* RODAPÉ */}

              <div className="telegram-modal-footer">

                <button
                  type="button"
                  className="telegram-modal-button"
                  onClick={() =>
                    setMostrarLembretes(false)
                  }
                >
                  Entendi
                </button>

              </div>

            </div>
          </div>
        )}

        {/* ===================================================
            LABORATÓRIOS DISPONÍVEIS
            =================================================== */}

        <section className="laboratories-section">

          <h2>
            Laboratórios disponíveis
          </h2>

          <div className="laboratories-grid">

            {laboratorios.map((lab, index) => (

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

            ))}

          </div>

        </section>

      </main>

      {/* =====================================================
          ESTILOS EXCLUSIVOS DA SEÇÃO TELEGRAM
          ===================================================== */}

      <style>{`
        .telegram-reminder-section {
          width: 100%;
          margin-top: 22px;
          margin-bottom: 28px;
        }

        .telegram-reminder-card {
          display: flex;
          align-items: center;
          width: 100%;
          min-height: 78px;
          padding: 16px 18px;
          gap: 15px;
          border: 1px solid var(--gray-200);
          border-radius: var(--radius-md);
          color: inherit;
          background: var(--white);
          box-shadow: var(--shadow-sm);
          text-align: left;
          transition:
            border-color 0.2s ease,
            transform 0.2s ease,
            box-shadow 0.2s ease,
            background 0.2s ease;
        }

        .telegram-reminder-card:hover {
          border-color: var(--gold-400);
          background: #fffdf7;
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }

        .telegram-reminder-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          border: 1px solid #f2dfaa;
          border-radius: 12px;
          background: var(--gold-100);
          font-size: 21px;
        }

        .telegram-reminder-content {
          flex: 1;
          min-width: 0;
        }

        .telegram-reminder-content h2 {
          margin: 0 0 4px;
          color: var(--navy-900);
          font-size: 16px;
          line-height: 1.2;
          font-weight: 800;
        }

        .telegram-reminder-content p {
          margin: 0;
          color: var(--gray-500);
          font-size: 11px;
          line-height: 1.4;
        }

        .telegram-reminder-arrow {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 32px;
          width: 32px;
          height: 32px;
          border-radius: 9px;
          color: var(--navy-900);
          background: var(--gray-100);
          font-size: 16px;
          transition:
            background 0.2s ease,
            transform 0.2s ease;
        }

        .telegram-reminder-card:hover .telegram-reminder-arrow {
          background: var(--gold-100);
          transform: translateX(2px);
        }

        /* OVERLAY */

        .telegram-modal-overlay {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          background: rgba(6, 22, 36, 0.62);
          backdrop-filter: blur(5px);
          -webkit-backdrop-filter: blur(5px);
        }

        /* MODAL */

        .telegram-modal {
          width: min(100%, 720px);
          max-height: calc(100vh - 40px);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border: 1px solid rgba(255, 255, 255, 0.55);
          border-radius: var(--radius-lg);
          background: var(--white);
          box-shadow: 0 25px 80px rgba(6, 22, 36, 0.3);
          animation: telegramModalOpen 0.2s ease-out;
        }

        @keyframes telegramModalOpen {
          from {
            opacity: 0;
            transform: translateY(10px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* CABEÇALHO MODAL */

        .telegram-modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
          padding: 22px 24px;
          border-bottom: 1px solid var(--gray-200);
          background: var(--white);
        }

        .telegram-modal-title-area {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
        }

        .telegram-modal-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          border: 1px solid #f2dfaa;
          border-radius: 12px;
          background: var(--gold-100);
          font-size: 20px;
        }

        .telegram-modal-title-area h2 {
          margin: 0 0 4px;
          color: var(--navy-900);
          font-size: 20px;
          line-height: 1.2;
          font-weight: 800;
        }

        .telegram-modal-title-area p {
          margin: 0;
          color: var(--gray-500);
          font-size: 12px;
          line-height: 1.4;
        }

        .telegram-modal-close {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 34px;
          width: 34px;
          height: 34px;
          padding: 0;
          border: 1px solid var(--gray-200);
          border-radius: 9px;
          color: var(--gray-600);
          background: var(--gray-50);
          font-size: 21px;
          line-height: 1;
          transition:
            background 0.2s ease,
            color 0.2s ease;
        }

        .telegram-modal-close:hover {
          color: var(--navy-900);
          background: var(--gray-100);
        }

        /* CORPO */

        .telegram-modal-body {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
        }

        .telegram-step {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          padding: 17px 0;
        }

        .telegram-step + .telegram-step {
          border-top: 1px solid var(--gray-200);
        }

        .telegram-step-number {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 34px;
          width: 34px;
          height: 34px;
          border-radius: 10px;
          color: var(--navy-900);
          background: var(--gold-100);
          font-size: 13px;
          font-weight: 900;
        }

        .telegram-step-content {
          flex: 1;
          min-width: 0;
        }

        .telegram-step-content h3 {
          margin: 0 0 6px;
          color: var(--navy-900);
          font-size: 15px;
          font-weight: 800;
        }

        .telegram-step-content p {
          margin: 0;
          color: var(--gray-600);
          font-size: 12px;
          line-height: 1.6;
        }

        .telegram-action-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 36px;
          margin-top: 11px;
          padding: 0 13px;
          border-radius: 8px;
          color: var(--navy-900);
          background: var(--gold-100);
          font-size: 11px;
          font-weight: 800;
          border: 1px solid #f2dfaa;
          transition:
            background 0.2s ease,
            transform 0.2s ease;
        }

        .telegram-action-button:hover {
          background: #ffefbd;
          transform: translateY(-1px);
        }

        .telegram-bot-name {
          display: inline-flex;
          align-items: center;
          min-height: 42px;
          margin-top: 10px;
          padding: 0 15px;
          border: 1px solid var(--gray-200);
          border-radius: 9px;
          color: var(--navy-900);
          background: var(--gray-50);
          font-size: 13px;
          font-weight: 800;
        }

        /* NOTIFICAÇÕES */

        .telegram-notifications {
          margin-top: 12px;
          padding: 18px;
          border: 1px solid var(--gray-200);
          border-radius: var(--radius-md);
          background: var(--gray-50);
        }

        .telegram-notifications-title {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-bottom: 13px;
        }

        .telegram-notifications-title span {
          font-size: 17px;
        }

        .telegram-notifications-title h3 {
          margin: 0;
          color: var(--navy-900);
          font-size: 15px;
          font-weight: 800;
        }

        .telegram-notification-card {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 13px;
          border: 1px solid var(--gray-200);
          border-radius: 10px;
          background: var(--white);
        }

        .telegram-notification-card + .telegram-notification-card {
          margin-top: 9px;
        }

        .telegram-notification-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex: 0 0 32px;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: var(--gold-100);
          font-size: 15px;
        }

        .telegram-notification-card h4 {
          margin: 0 0 3px;
          color: var(--navy-900);
          font-size: 12px;
          font-weight: 800;
        }

        .telegram-notification-card p {
          margin: 0;
          color: var(--gray-500);
          font-size: 11px;
          line-height: 1.5;
        }

        /* RODAPÉ */

        .telegram-modal-footer {
          display: flex;
          justify-content: flex-end;
          padding: 15px 24px;
          border-top: 1px solid var(--gray-200);
          background: var(--white);
        }

        .telegram-modal-button {
          min-height: 40px;
          padding: 0 17px;
          border: 0;
          border-radius: 9px;
          color: var(--white);
          background: var(--navy-900);
          font-size: 12px;
          font-weight: 800;
          transition:
            background 0.2s ease,
            transform 0.2s ease;
        }

        .telegram-modal-button:hover {
          background: var(--navy-800);
          transform: translateY(-1px);
        }

        /* =================================================
           CELULAR
           ================================================= */

        @media (max-width: 650px) {
          .telegram-reminder-section {
            margin-top: 16px;
            margin-bottom: 22px;
          }

          .telegram-reminder-card {
            min-height: 72px;
            padding: 14px;
            gap: 11px;
          }

          .telegram-reminder-icon {
            flex-basis: 40px;
            width: 40px;
            height: 40px;
            font-size: 18px;
          }

          .telegram-reminder-content h2 {
            font-size: 14px;
          }

          .telegram-reminder-content p {
            font-size: 10px;
          }

          .telegram-reminder-arrow {
            flex-basis: 29px;
            width: 29px;
            height: 29px;
          }

          .telegram-modal-overlay {
            align-items: flex-end;
            padding: 0;
          }

          .telegram-modal {
            width: 100%;
            max-height: 92vh;
            border-radius: 18px 18px 0 0;
          }

          .telegram-modal-header {
            padding: 18px;
          }

          .telegram-modal-title-area {
            gap: 10px;
          }

          .telegram-modal-icon {
            flex-basis: 38px;
            width: 38px;
            height: 38px;
            font-size: 17px;
          }

          .telegram-modal-title-area h2 {
            font-size: 17px;
          }

          .telegram-modal-title-area p {
            font-size: 10px;
          }

          .telegram-modal-body {
            padding: 17px;
          }

          .telegram-step {
            gap: 11px;
            padding: 14px 0;
          }

          .telegram-step-number {
            flex-basis: 30px;
            width: 30px;
            height: 30px;
            font-size: 11px;
          }

          .telegram-step-content h3 {
            font-size: 14px;
          }

          .telegram-step-content p {
            font-size: 11px;
          }

          .telegram-bot-name {
            min-height: 38px;
            font-size: 12px;
          }

          .telegram-notifications {
            padding: 13px;
          }

          .telegram-notification-card {
            padding: 11px;
          }

          .telegram-notification-card p {
            font-size: 10px;
          }

          .telegram-modal-footer {
            padding: 12px 17px;
          }

          .telegram-modal-button {
            width: 100%;
          }
        }
      `}</style>
    </div>
  );
}

export default Schedule;