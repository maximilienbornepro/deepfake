import { SocketProvider } from './context/SocketContext';
import { Home } from './pages/Home';
import './App.css';

function App() {
  return (
    <SocketProvider>
      <Home />
    </SocketProvider>
  );
}

export default App;
