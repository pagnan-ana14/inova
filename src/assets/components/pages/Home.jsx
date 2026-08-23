import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "./service/supabase.js";

function Home() {
  const navigate = useNavigate();

  const [professor, setProfessor] = useState(null);
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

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

      // ==============================
      // PROFESSOR
      // ==============================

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

      // ==============================
      // RESERVAS DO PROFESSOR
      // ==============================

      const {
        data: reservasData,
        error: reservasError,
      } = await supabase
        .from("reservas")
        .select(`
          id,
          data,
          horario_inicio,
          horario_fim,
          status,
          laboratorios (
            id,
            nome,
            descricao
          ),
          turmas (
            id,
            nome
          ),
          disciplinas (
            id,
            nome
          )
        `)
        .eq("professor_id", professorData.id)
        .order("data", {
          ascending: true,
        })
        .order("horario_inicio", {
          ascending: true,
        });

      if (reservasError) {
        throw reservasError;
      }

      setReservas(reservasData || []);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);

      setErro(
        error?.message ||
          "Não foi possível carregar seus dados."
      );
    } finally {
      setCarregando(false);
    }
  }

  async function sair() {
    await supabase.auth.signOut();
    navigate("/");
  }

  function formatarData(data) {
    if (!data) {
      return "—";
    }

    const [ano, mes, dia] = data.split("-");

    return `${dia}/${mes}/${ano}`;
  }

  function formatarStatus(status) {
    if (!status) {
      return "Reservado";
    }

    return status;
  }

  if (carregando) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#f7f4ee",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            margin: "20px",
            padding: "35px",
            textAlign: "center",
            background: "#ffffff",
            borderRadius: "18px",
            boxShadow:
              "0 15px 45px rgba(11, 34, 54, 0.12)",
          }}
        >
          <div
            style={{
              width: "34px",
              height: "34px",
              margin: "0 auto 18px",
              border: "3px solid #d9e0e6",
              borderTopColor: "#d4a43a",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />

          <h2
            style={{
              margin: 0,
              color: "#0b2236",
              fontSize: "20px",
            }}
          >
            Preparando seu ambiente
          </h2>

          <p
            style={{
              margin: "8px 0 0",
              color: "#667482",
              fontSize: "14px",
            }}
          >
            Só um instante...
          </p>

          <style>
            {`
              @keyframes spin {
                from {
                  transform: rotate(0deg);
                }

                to {
                  transform: rotate(360deg);
                }
              }
            `}
          </style>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
      }}
    >
      {/* ==============================
          NAVBAR
      ============================== */}

      <header className="navbar">
        <div className="navbar-container">
          <Link
            to="/home"
            className="navbar-brand"
          >
            <span>
              Chronos
            </span>
          </Link>

          <nav className="navbar-links">
            <Link
              to="/home"
              className="active"
            >
              Início
            </Link>

            <Link to="/agenda">
              Laboratórios
            </Link>
          </nav>

          <button
            className="btn btn-secondary"
            onClick={sair}
          >
            Sair
          </button>
        </div>
      </header>

      <main className="dashboard">

        {/* ==============================
            ERRO
        ============================== */}

        {erro && (
          <div className="alert alert-error">
            {erro}
          </div>
        )}

        {/* ==============================
            HERO
        ============================== */}

        <section
          className="hero"
          style={{
            marginBottom: "28px",
          }}
        >
          <div
            style={{
              position: "relative",
              zIndex: 1,
            }}
          >
            <p
              style={{
                margin: "0 0 10px",
                color: "#d4a43a",
                fontSize: "13px",
                fontWeight: "bold",
                textTransform: "uppercase",
                letterSpacing: "1.5px",
              }}
            >
              Painel do professor
            </p>

            <h1>
              Olá, {professor?.nome || "Professor"}.
            </h1>

            <p>
              Organize suas aulas, encontre laboratórios
              disponíveis e faça suas reservas em poucos
              segundos.
            </p>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "12px",
                marginTop: "28px",
              }}
            >
              <Link
                to="/agenda"
                className="btn btn-gold"
              >
                Ver laboratórios
              </Link>

              <Link
                to="/agenda"
                className="btn"
                style={{
                  color: "#ffffff",
                  background:
                    "rgba(255,255,255,0.10)",
                  border:
                    "1px solid rgba(255,255,255,0.20)",
                }}
              >
                Fazer uma reserva
              </Link>
            </div>
          </div>
        </section>

        {/* ==============================
            ESTATÍSTICAS
        ============================== */}

        <div className="dashboard-grid">

          <div className="stat-card">
            <div className="stat-label">
              Laboratórios
            </div>

            <div className="stat-value">
              05
            </div>

            <p
              style={{
                margin: "7px 0 0",
                color: "#667482",
                fontSize: "13px",
              }}
            >
              Espaços disponíveis
            </p>
          </div>

          <div className="stat-card">
            <div className="stat-label">
              Suas turmas
            </div>

            <div className="stat-value">
              —
            </div>

            <p
              style={{
                margin: "7px 0 0",
                color: "#667482",
                fontSize: "13px",
              }}
            >
              Configuradas no cadastro
            </p>
          </div>

          <div className="stat-card">
            <div className="stat-label">
              Reservas
            </div>

            <div className="stat-value">
              {reservas.length}
            </div>

            <p
              style={{
                margin: "7px 0 0",
                color: "#667482",
                fontSize: "13px",
              }}
            >
              Reservas cadastradas
            </p>
          </div>

          <div className="stat-card">
            <div className="stat-label">
              Status
            </div>

            <div
              style={{
                marginTop: "12px",
              }}
            >
              <span className="badge badge-success">
                Conta ativa
              </span>
            </div>

            <p
              style={{
                margin: "10px 0 0",
                color: "#667482",
                fontSize: "13px",
              }}
            >
              Acesso liberado
            </p>
          </div>

        </div>

        {/* ==============================
            RESERVAS
        ============================== */}

        <section
          className="card"
          style={{
            marginTop: "20px",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "15px",
              marginBottom: "22px",
            }}
          >
            <div>
              <h2 className="card-title">
                Minhas reservas
              </h2>

              <p className="card-text">
                Consulte suas próximas reservas de
                laboratório.
              </p>
            </div>

            <Link
              to="/agenda"
              className="btn btn-gold"
            >
              Nova reserva
            </Link>
          </div>

          {reservas.length === 0 ? (
            <div
              style={{
                padding: "30px",
                textAlign: "center",
                background: "#f7f9fa",
                borderRadius: "12px",
              }}
            >
              <strong
                style={{
                  display: "block",
                  color: "#0b2236",
                  marginBottom: "7px",
                }}
              >
                Você ainda não possui reservas.
              </strong>

              <p
                style={{
                  margin: 0,
                  color: "#667482",
                  fontSize: "14px",
                }}
              >
                Faça sua primeira reserva para ela
                aparecer aqui.
              </p>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gap: "12px",
              }}
            >
              {reservas.map((reserva) => (
                <div
                  key={reserva.id}
                  style={{
                    padding: "18px",
                    border: "1px solid #dce3e8",
                    borderRadius: "12px",
                    background: "#ffffff",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: "15px",
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong
                        style={{
                          display: "block",
                          color: "#0b2236",
                          fontSize: "16px",
                          marginBottom: "6px",
                        }}
                      >
                        {reserva.laboratorios?.nome ||
                          "Laboratório"}
                      </strong>

                      <p
                        style={{
                          margin: 0,
                          color: "#667482",
                          fontSize: "13px",
                        }}
                      >
                        {reserva.turmas?.nome ||
                          "Turma"}{" "}
                        •{" "}
                        {reserva.disciplinas?.nome ||
                          "Disciplina"}
                      </p>
                    </div>

                    <span
                      className="badge badge-gold"
                    >
                      {formatarStatus(
                        reserva.status
                      )}
                    </span>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "18px",
                      marginTop: "15px",
                      paddingTop: "14px",
                      borderTop:
                        "1px solid #edf0f2",
                    }}
                  >
                    <div>
                      <small
                        style={{
                          display: "block",
                          color: "#8a96a1",
                          fontSize: "11px",
                          fontWeight: "bold",
                          marginBottom: "4px",
                        }}
                      >
                        DATA
                      </small>

                      <strong
                        style={{
                          color: "#0b2236",
                          fontSize: "13px",
                        }}
                      >
                        {formatarData(
                          reserva.data
                        )}
                      </strong>
                    </div>

                    <div>
                      <small
                        style={{
                          display: "block",
                          color: "#8a96a1",
                          fontSize: "11px",
                          fontWeight: "bold",
                          marginBottom: "4px",
                        }}
                      >
                        HORÁRIO
                      </small>

                      <strong
                        style={{
                          color: "#0b2236",
                          fontSize: "13px",
                        }}
                      >
                        {reserva.horario_inicio}{" "}
                        às{" "}
                        {reserva.horario_fim}
                      </strong>
                    </div>

                    <div>
                      <small
                        style={{
                          display: "block",
                          color: "#8a96a1",
                          fontSize: "11px",
                          fontWeight: "bold",
                          marginBottom: "4px",
                        }}
                      >
                        LABORATÓRIO
                      </small>

                      <strong
                        style={{
                          color: "#0b2236",
                          fontSize: "13px",
                        }}
                      >
                        {reserva.laboratorios?.nome ||
                          "—"}
                      </strong>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ==============================
            LABORATÓRIOS + PERFIL
        ============================== */}

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "minmax(0, 1.5fr) minmax(280px, 0.8fr)",
            gap: "20px",
          }}
        >

          <div className="card">

            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "15px",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 className="card-title">
                  Laboratórios
                </h2>

                <p className="card-text">
                  Consulte os espaços disponíveis
                  para suas aulas.
                </p>
              </div>

              <span className="badge badge-gold">
                5 espaços
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(2, minmax(0, 1fr))",
                gap: "12px",
              }}
            >

              {[
                {
                  nome: "Laboratório 1",
                  descricao:
                    "Computadores pretos",
                },
                {
                  nome: "Laboratório 2",
                  descricao:
                    "Notebooks",
                },
                {
                  nome: "Laboratório 3",
                  descricao:
                    "Computadores amarelos",
                },
                {
                  nome: "Laboratório 4",
                  descricao:
                    "Chromebooks",
                },
                {
                  nome: "Laboratório 5",
                  descricao:
                    "Tablets",
                },
              ].map((laboratorio, index) => (
                <Link
                  key={laboratorio.nome}
                  to="/agenda"
                  className="card"
                  style={{
                    padding: "18px",
                    boxShadow: "none",
                    gridColumn:
                      index === 4
                        ? "1 / -1"
                        : undefined,
                  }}
                >
                  <strong
                    style={{
                      color: "#0b2236",
                    }}
                  >
                    {laboratorio.nome}
                  </strong>

                  <p
                    style={{
                      margin: "6px 0 0",
                      color: "#667482",
                      fontSize: "13px",
                    }}
                  >
                    {laboratorio.descricao}
                  </p>
                </Link>
              ))}

            </div>

          </div>

          <div className="card">

            <h2 className="card-title">
              Seu perfil
            </h2>

            <p
              className="card-text"
              style={{
                marginBottom: "20px",
              }}
            >
              Informações da sua conta.
            </p>

            <div
              style={{
                padding: "15px",
                background: "#f7f9fa",
                borderRadius: "10px",
                marginBottom: "12px",
              }}
            >
              <div
                style={{
                  color: "#667482",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                NOME
              </div>

              <strong
                style={{
                  color: "#0b2236",
                }}
              >
                {professor?.nome ||
                  "Professor"}
              </strong>
            </div>

            <div
              style={{
                padding: "15px",
                background: "#f7f9fa",
                borderRadius: "10px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  color: "#667482",
                  fontSize: "12px",
                  marginBottom: "5px",
                }}
              >
                E-MAIL
              </div>

              <strong
                style={{
                  color: "#0b2236",
                  wordBreak: "break-word",
                }}
              >
                {professor?.email || "—"}
              </strong>
            </div>

            <Link
              to="/agenda"
              className="btn btn-primary btn-full"
            >
              Acessar agenda
            </Link>

          </div>

        </section>

      </main>

      <footer className="footer">
        <strong>Chronos</strong>

        <div
          style={{
            marginTop: "6px",
            fontSize: "13px",
          }}
        >
          Gestão inteligente de laboratórios
        </div>
      </footer>
    </div>
  );
}

export default Home;