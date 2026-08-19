import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from './service/supabase.js'

function Cadastro() {
  const navigate = useNavigate()

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')

  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function cadastrar(e) {
    e.preventDefault()

    setErro('')

    if (!nome || !email || !senha || !confirmarSenha) {
      setErro('Preencha todos os campos.')
      return
    }

    if (senha !== confirmarSenha) {
      setErro('As senhas não são iguais.')
      return
    }

    if (senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    setCarregando(true)

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,

        options: {
          data: {
            nome: nome.trim(),
          },

         emailRedirectTo: 'http://localhost:5173/',
        },
      })

      if (error) {
        throw error
      }

      console.log('Usuário criado:', data.user)

      /*
        Como a confirmação de e-mail está ativada,
        normalmente não teremos uma sessão neste momento.

        O professor recebe o e-mail e precisa clicar
        no link de confirmação.
      */

      navigate('/confirmacao')

    } catch (error) {
      console.error('Erro no cadastro:', error)

      setErro(
        error.message || 'Não foi possível realizar o cadastro.'
      )
    } finally {
      setCarregando(false)
    }
  }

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
          width: '400px',
          maxWidth: '100%',
          padding: '30px',
          backgroundColor: 'white',
          borderRadius: '10px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        }}
      >
        <h1>Criar conta</h1>

        <p>
          Cadastre-se para poder reservar os laboratórios.
        </p>

        <form onSubmit={cadastrar}>

          <div style={{ marginBottom: '15px' }}>
            <label>Nome</label>

            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Digite seu nome"
              style={{
                width: '100%',
                padding: '10px',
                marginTop: '5px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label>E-mail</label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite seu e-mail"
              style={{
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
                width: '100%',
                padding: '10px',
                marginTop: '5px',
                boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label>Confirmar senha</label>

            <input
              type="password"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              placeholder="Digite a senha novamente"
              style={{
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
            style={{
              width: '100%',
              padding: '12px',
              cursor: carregando ? 'not-allowed' : 'pointer',
            }}
          >
            {carregando ? 'Cadastrando...' : 'Cadastrar'}
          </button>

        </form>

        <div style={{ marginTop: '20px', textAlign: 'center' }}>
          <button
            type="button"
            onClick={() => navigate('/')}
          >
            Já tenho uma conta
          </button>
        </div>

      </div>
    </div>
  )
}

export default Cadastro