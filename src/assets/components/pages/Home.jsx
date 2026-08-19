import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from './service/supabase.js'

function Home() {
  const navigate = useNavigate()

  const [professor, setProfessor] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregarProfessor() {
      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser()

        if (authError) {
          throw authError
        }

        if (!user) {
          navigate('/')
          return
        }

        const { data, error } = await supabase
          .from('professores')
          .select('*')
          .eq('auth_user_id', user.id)
          .single()

        if (error) {
          throw error
        }

        setProfessor(data)
      } catch (error) {
        console.error('Erro ao carregar professor:', error)
        setErro('Não foi possível carregar seus dados.')
      } finally {
        setCarregando(false)
      }
    }

    carregarProfessor()
  }, [navigate])

  async function sair() {
    await supabase.auth.signOut()
    navigate('/')
  }

  if (carregando) {
    return (
      <div style={{ padding: '30px' }}>
        <h1>Carregando...</h1>
      </div>
    )
  }

  return (
    <div style={{ padding: '30px' }}>
      <h1>Dashboard</h1>

      {erro && (
        <p style={{ color: 'red' }}>
          {erro}
        </p>
      )}

      {professor && (
        <div>
          <h2>Olá, {professor.nome}! 👋</h2>
          <p>E-mail: {professor.email}</p>
        </div>
      )}

      <hr />

      <h2>Reserva de laboratórios</h2>

      <p>
        Escolha um laboratório e consulte os horários disponíveis.
      </p>

      <Link to="/agenda">
        <button>Ver laboratórios e horários</button>
      </Link>

      <br />
      <br />

      <button onClick={sair}>
        Sair
      </button>
    </div>
  )
}

export default Home