import { createRoot } from 'react-dom/client';
import MeetingPage from './sections/MeetingPage';
import './index.css';

// New conversations start inline in the homepage process section.
// This URL is reserved for private approval and reschedule links.
if (!new URLSearchParams(window.location.hash.slice(1)).get('id')) {
  window.location.replace('/#process-booking');
} else {
  createRoot(document.getElementById('root')!).render(<MeetingPage />);
}
