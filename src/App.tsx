import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { End } from './pages/End'
import { GamesPage } from './pages/GamesPage'
import { CreateLesson } from './pages/CreateLesson'
import { Dashboard } from './pages/Dashboard'
import { GameLibrary } from './pages/GameLibrary'
import { Results } from './pages/Results'
import { Tools } from './pages/Tools'
import { LessonsLibrary } from './pages/LessonsLibrary'
import { Play } from './pages/Play'
import { Privacy } from './pages/Privacy'
import { Review } from './pages/Review'
import { Setup } from './pages/Setup'
import { Teacher } from './pages/Teacher'
import { Wheel } from './pages/Wheel'
import { A11yProvider } from './state/a11y'
import { StoreProvider } from './state/store'

export default function App() {
  return (
    <A11yProvider>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Dashboard />} />
              <Route path="library" element={<LessonsLibrary />} />
              <Route path="games-library" element={<GameLibrary />} />
              <Route path="tools" element={<Tools />} />
              <Route path="results" element={<Results />} />
              <Route path="create" element={<CreateLesson />} />
              <Route path="teacher" element={<Teacher />} />
              <Route path="wheel" element={<Wheel />} />
              <Route path="lesson" element={<Navigate to="/create" replace />} />
              <Route path="games" element={<GamesPage />} />
              <Route path="review" element={<Review />} />
              <Route path="setup/:gameId" element={<Setup />} />
              <Route path="play" element={<Play />} />
              <Route path="end" element={<End />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </StoreProvider>
    </A11yProvider>
  )
}
