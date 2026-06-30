import { useState } from 'react';
import { ToggleButton } from './components/ToggleButton';
import './App.css';

function App() {
  const [isDark, setIsDark] = useState(false);

  return (
    <div className={`page${isDark ? ' page--dark' : ''}`}>
      <h1 className="title">Sun / Moon Toggle</h1>
      <ToggleButton defaultDark={false} onChange={setIsDark} />
      <p className="label">{isDark ? 'Night mode' : 'Day mode'}</p>
    </div>
  );
}

export default App;
