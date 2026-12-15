import LoginSessionScreen from '../login-session-screen';
import SessionGate from './session-gate';
// Route streaming uses the same sky and lock until account authorization finishes.
export default function PanelLoading(){return <LoginSessionScreen><SessionGate message="Oturum bilgileri kontrol ediliyor…"/></LoginSessionScreen>}
