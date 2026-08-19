import { useNavigate } from 'react-router-dom'

function Confirmacao() {
  const navigate = useNavigate()

  const hash = window.location.hash

  const params = new URLSearchParams(hash.substring(1))

  const erro = params.get('error')
  const codigo = params.get('error_code')

  const linkExpirado = erro === 'access_denied' || codigo === 'otp_expired'

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        padding: '20px',
      }}
    >
      <div
        style={{
          width: '450px',
          maxWidth: '100%',
          padding: '40px',
          backgroundColor: 'white',
          borderRadius: '12px',
          textAlign: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        }}
      >

        {linkExpirado ? (
          <>
            <h1>Link expirado</h1>

            <p>
              Este link de confirmação não é mais válido.
            </p>

            <p>
              Faça um novo cadastro ou solicite um
              novo e-mail de confirmação.
            </p>

            <button
              onClick={() => navigate('/')}
              style={{
                padding: '12px 20px',
                cursor: 'pointer',
              }}
            >
              Ir para o login
            </button>
          </>
        ) : (
          <>
            <h1>Verifique seu e-mail 📧</h1>

            <p>
              Enviamos um link de confirmação para
              o e-mail informado no cadastro.
            </p>

            <p>
              Abra sua caixa de entrada e clique no
              botão de confirmação.
            </p>

            <p>
              Depois de confirmar seu e-mail,
              você poderá fazer login.
            </p>

            <button
              onClick={() => navigate('/')}
              style={{
                marginTop: '20px',
                padding: '12px 20px',
                cursor: 'pointer',
              }}
            >
              Ir para o login
            </button>
          </>
        )}

      </div>
    </div>
  )
}

export default Confirmacao