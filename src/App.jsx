import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import EcraCarregamento from './componentes/EcraCarregamento'
import EcraLogin from './componentes/EcraLogin'
import EcraEsqueciSenha from './componentes/EcraEsqueciSenha'
import EcraRedefinirSenha from './componentes/EcraRedefinirSenha'
import RotaProtegida from './componentes/RotaProtegida'
import LayoutAdmin from './componentes/LayoutAdmin'
import EcraPainel from './componentes/EcraPainel'
import EcraUtilizador from './componentes/EcraUtilizador'
import EcraUtilizadores from './componentes/EcraUtilizadores'
import EcraFontes from './componentes/EcraFontes'
import EcraImportar from './componentes/EcraImportar'
import EcraCategorias from './componentes/EcraCategorias'
import EcraCategoria from './componentes/EcraCategoria'
import EcraIngredientes from './componentes/EcraIngredientes'
import EcraIngrediente from './componentes/EcraIngrediente'
import EcraCalculadora from './componentes/EcraCalculadora'
import EcraConta from './componentes/EcraConta'
import EcraModeracao from './componentes/EcraModeracao'
import EcraReceita from './componentes/EcraReceita'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<EcraCarregamento />} />
        <Route path="/login" element={<EcraLogin />} />
        <Route path="/esqueci-senha" element={<EcraEsqueciSenha />} />
        <Route path="/redefinir-senha" element={<EcraRedefinirSenha />} />

        {/* Tudo o que está aqui dentro exige sessão de admin */}
        <Route element={<RotaProtegida />}>
          <Route element={<LayoutAdmin />}>
            <Route path="/painel" element={<EcraPainel />} />
            <Route path="/utilizadores" element={<EcraUtilizadores />} />
            <Route path="/utilizadores/:id" element={<EcraUtilizador />} />
            <Route path="/fontes-dados" element={<EcraFontes />} />
            <Route path="/importar" element={<EcraImportar />} />
            <Route path="/categorias" element={<EcraCategorias />} />
            <Route path="/categorias/:id" element={<EcraCategoria />} />
            <Route path="/ingredientes" element={<EcraIngredientes />} />
            <Route path="/ingredientes/calculadora" element={<EcraCalculadora />} />
            <Route path="/ingredientes/:id" element={<EcraIngrediente />} />
            <Route path="/moderacao" element={<EcraModeracao />} />
            <Route path="/moderacao/:id" element={<EcraReceita />} />
            <Route path="/conta" element={<EcraConta />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
