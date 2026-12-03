import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { JsonForms } from '@jsonforms/react';
import { materialCells, materialRenderers } from '@jsonforms/material-renderers';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import IconButton from '@mui/material/IconButton';
import Brightness4 from '@mui/icons-material/Brightness4';
import Brightness7 from '@mui/icons-material/Brightness7';
import './demo.css';

const clone = value => JSON.parse(JSON.stringify(value || {}));

function Form({ schema, uischema, data }) {
  const [value, setValue] = useState(() => clone(data));
  return React.createElement(JsonForms, {
    schema,
    uischema,
    data: value,
    cells: materialCells,
    renderers: materialRenderers,
    onChange: event => setValue(event.data)
  });
}

function App({ config }) {
  const [mode, setMode] = useState(() => {
    const saved = localStorage.getItem('cjf-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const theme = React.useMemo(() => createTheme({
    palette: { mode },
    components: {
      MuiTextField: {
        defaultProps: {
          variant: 'standard'
        }
      }
    }
  }), [mode]);

  const toggle = () => {
    const next = mode === 'dark' ? 'light' : 'dark';
    localStorage.setItem('cjf-theme', next);
    setMode(next);
  };

  return React.createElement(ThemeProvider, { theme },
    React.createElement(CssBaseline, { enableColorScheme: true }),
    React.createElement(IconButton, {
      onClick: toggle,
      'aria-label': mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      title: mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      sx: { position: 'fixed', top: 16, right: 16, zIndex: 10 }
    }, mode === 'dark'
      ? React.createElement(Brightness7)
      : React.createElement(Brightness4)),
    React.createElement('div', { className: 'page' },
      React.createElement('h1', null, 'JSON Forms React Material'),
      React.createElement(Form, {
        schema: config.model,
        uischema: config.view,
        data: config.data
      })
    )
  );
}

fetch('/example/index.json', { cache: 'no-store' })
  .then(response => {
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return response.json();
  })
  .then(config => {
    createRoot(document.getElementById('root')).render(
      React.createElement(App, { config })
    );
  })
  .catch(error => {
    document.body.textContent = String(error);
    console.error(error);
  });
