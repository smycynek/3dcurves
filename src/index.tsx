/* eslint-disable @typescript-eslint/no-non-null-assertion */
/* @refresh reload */
import { render } from '@solidjs/web';
import './index.css';
import App from './App.tsx';

const root = document.getElementById('root');

render(() => <App />, root!);
