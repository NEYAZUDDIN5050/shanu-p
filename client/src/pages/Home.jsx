import { motion } from 'framer-motion';
import Certifications from '../components/sections/Certifications';
import Hero from '../components/sections/Hero';
import Therapies from '../components/sections/Therapies';
import About from '../components/sections/About';
import Testimonials from '../components/sections/Testimonials';
import BookAppointment  from '../components/sections/BookAppointment';
import Contacts from "../components/sections/Contacts";
import YoutubeContent from "../components/sections/YoutubeContent";
export default function Home() {
  return (
    <>
      <Hero />
      <Therapies />
      <Certifications />
      <About />
      <Testimonials />
      <YoutubeContent />
      <BookAppointment />
      <Contacts />
    </>
  );
}
