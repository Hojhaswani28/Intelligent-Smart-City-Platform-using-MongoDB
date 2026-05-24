import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Toaster } from 'react-hot-toast';
import DashboardLayout from './layouts/DashboardLayout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Traffic from './pages/Traffic';
import Waste from './pages/Waste';
import Utility from './pages/Utility';
import Safety from './pages/Safety';
import Feedback from './pages/Feedback';
import AdminPanel from './pages/AdminPanel';
import Community from './pages/Community';
import Shop from './pages/Shop';
import Orders from './pages/Orders';
import ServiceBooking from './pages/ServiceBooking';
import GovServices from './pages/GovServices';
import EmergencyServices from './pages/EmergencyServices';
import SmartTransport from './pages/SmartTransport';


const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  if (!user || user.role !== 'Admin') return <Navigate to="/dashboard" />;
  return children;
};

const App = () => {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <DashboardLayout>
                  <Routes>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/traffic" element={<Traffic />} />
                    <Route path="/waste" element={<Waste />} />
                    <Route path="/utility" element={<Utility />} />
                    <Route path="/safety" element={<Safety />} />
                    <Route path="/community" element={<Community />} />
                    <Route path="/shop" element={<Shop />} />
                    <Route path="/orders" element={<Orders />} />
                    <Route path="/service-booking" element={<ServiceBooking />} />

                    <Route path="/feedback" element={<Feedback />} />
                    <Route path="/emergency" element={<EmergencyServices />} />
                    <Route path="/gov-services" element={<GovServices />} />
                    <Route path="/public-transport" element={<SmartTransport />} />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminPanel />
                        </AdminRoute>
                      }
                    />
                    <Route path="/" element={<Navigate to="/dashboard" />} />
                  </Routes>
                </DashboardLayout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
