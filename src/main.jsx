import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './christmas.css'; // seasonal theme — delete this line to go back to the normal look

createRoot(document.getElementById('root')).render(<App />);
