import HeroReport from './hero-report';
import {OpticalStory} from './home-scenes';
/** The original report and optical scene use the same finite animation clocks as home. */
export default function LoginVisual(){return <aside className="login-visual landing next-generation" aria-label="Örnek karne ve değerlendirme görünümü"><div className="login-report-display ks-home-hero"><HeroReport/></div><div className="login-optical-display"><OpticalStory/></div></aside>}
