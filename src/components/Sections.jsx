import About from './About.jsx';
import Projects from './Projects.jsx';
import OpenSource from './OpenSource.jsx';
import Videos from './Videos.jsx';
import Journey from './Journey.jsx';
import Stack from './Stack.jsx';
import Contact from './Contact.jsx';

export default function Sections() {
  return (
    <>
      {/* the black block the scroll camera fades into */}
      <About />
      <Projects />
      <OpenSource />
      {/* the video carousel comes after the work, then the journey */}
      <Videos />
      <Journey />
      <Stack />
      <Contact />
    </>
  );
}
