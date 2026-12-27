import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AppLayout from "./AppLayout";
import ProtectedRoute from "./ProtectedRoute";
import CreateIssue from "./pages/CreateIssue";
import Dashboard from "./pages/Dashboard";
import IssueDetails from "./pages/IssueDetails";
import Issues from "./pages/Issues";
import Login from "./pages/Login";
import Projects from "./pages/Projects";
import Register from "./pages/Register";
import Releases from "./pages/Releases";
import Sprints from "./pages/Sprints";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/issues" element={<Issues />} />
            <Route path="/issues/:id" element={<IssueDetails />} />
            <Route path="/create-issue" element={<CreateIssue />} />
            <Route path="/sprints" element={<Sprints />} />
            <Route path="/releases" element={<Releases />} />
            <Route path="/projects" element={<Projects />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
