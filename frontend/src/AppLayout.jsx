import { useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import "./AppLayout.css";

function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="bf-app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="bf-app-main-col">
        <Navbar onMenuOpen={() => setSidebarOpen(true)} />
        <main className="bf-app-content">
          <div className="bf-app-container">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default AppLayout;
