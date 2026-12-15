import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/nanum-pen-script/400.css';
import '@fontsource/gaegu/400.css';
import '@fontsource/gamja-flower/400.css';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './styles/app.css';
import { App } from './ui/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
