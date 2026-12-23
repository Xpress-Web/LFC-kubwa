import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedAdmin from "./components/ProtectedAdmin";
import AdminLogin from "./pages/AdminLogin";
import Home from "./pages/Home";
import Sermons from "./pages/Sermons";
import Books from "./pages/Books";
import Gallery from "./pages/Gallery";
import Events from "./pages/Events";
import About from "./pages/About";
import Ministries from "./pages/Ministries";
import Contact from "./pages/Contact";
import Prayer from "./pages/Prayer";
import Giving from "./pages/Giving";
import Testimonies from "./pages/Testimonies";

import { ChurchProvider } from "./hooks/useChurchInfo";
import { SiteContentProvider } from "./hooks/useSiteContent";

import "./App.css";

function PublicLayout() {
  return (
    <>
      <Navbar />

      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/sermons" element={<Sermons />} />
          <Route path="/books" element={<Books />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/events" element={<Events />} />
          <Route path="/about" element={<About />} />
          <Route path="/ministries" element={<Ministries />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/prayer" element={<Prayer />} />
          <Route path="/testimonies" element={<Testimonies />} />
          <Route path="/giving" element={<Giving />} />
        </Routes>
      </main>

      <Footer />
    </>
  );
}

function App() {
  return (
    <ChurchProvider>
    <SiteContentProvider>
    <BrowserRouter>
      <ScrollToTop />

      <Routes>
        <Route path="/admin-login" element={<AdminLogin />} />

        <Route path="/admin" element={<ProtectedAdmin />} />

        <Route path="*" element={<PublicLayout />} />
      </Routes>
    </BrowserRouter>
    </SiteContentProvider>
    </ChurchProvider>
  );
}

export default App;
