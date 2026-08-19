import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from './service/supabase.js'

function Login() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function entrar(e) {
    e.preventDefault()

    setErro('')

    if (!email || !senha) {
      setErro('Preencha o e-mail e a senha.')
      return
    }

    setCarregando(true)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      })

      console.log('Resultado do login:', data)
      console.log('Erro do login:', error)

      if (error) {
        throw error
      }

      if (!data.session) {
        setErro('Login realizado, mas nenhuma sessão foi criada.')
        return
      }

      navigate('/home')

    } catch (error) {
      console.error('Erro completo do login:', error)

      setErro(error.message || 'Erro ao fazer login.')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div
      style={{
        maxWidth: '400px',
        margin: '80px auto',
        padding: '30px',
      }}
    >
      <h1>Login</h1>

      <form onSubmit={entrar}>

        <div style={{ marginBottom: '15px' }}>
          <label>E-mail</label>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Digite seu e-mail"
            style={{
              display: 'block',
              width: '100%',
              padding: '10px',
              marginTop: '5px',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label>Senha</label>

          <input
            type="password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            placeholder="Digite sua senha"
            style={{
              display: 'block',
              width: '100%',
              padding: '10px',
              marginTop: '5px',
              boxSizing: 'border-box',
            }}
          />
        </div>

        {erro && (
          <p style={{ color: 'red' }}>
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
        >
          {carregando ? 'Entrando...' : 'Entrar'}
        </button>

      </form>

      <div style={{ marginTop: '20px' }}>
        <p>Não possui cadastro?</p>

        <Link to="/cadastro">
          <button>Criar conta</button>
        </Link>
      </div>
    </div>
  )
}

export default Login