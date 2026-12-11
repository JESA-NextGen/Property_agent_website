import { Routes, Route, Link, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Listings from './pages/Listings.jsx';
import Property from './pages/Property.jsx';
import { PostProperty, Shortlist, About, Contact } from './pages/InfoPages.jsx';
import Admin from './admin/Admin.jsx';
import Icon from './components/Icon.jsx';

function NotFound() {
  return (
    <div className="wrap" style={{ padding: '80px 0 120px' }}>
      <div className="empty"><Icon name="info" size={34} /><h3>This page could not be found</h3><Link to="/" className="btn btn-primary btn-sm">Go to home</Link></div>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/admin" element={<Admin />} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="properties" element={<Listings page="all" />} />
        <Route path="buy" element={<Listings key="buy" page="buy" />} />
        <Route path="rent" element={<Listings key="rent" page="rent" />} />
        <Route path="lease" element={<Listings key="lease" page="lease" />} />
        <Route path="commercial" element={<Listings key="commercial" page="commercial" />} />
        <Route path="plots" element={<Listings key="plots" page="plots" />} />
        <Route path="projects" element={<Listings key="projects" page="projects" />} />
        <Route path="property/:ref" element={<Property />} />
        <Route path="post-property" element={<PostProperty />} />
        <Route path="sell" element={<Navigate to="/post-property" replace />} />
        <Route path="shortlist" element={<Shortlist />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
