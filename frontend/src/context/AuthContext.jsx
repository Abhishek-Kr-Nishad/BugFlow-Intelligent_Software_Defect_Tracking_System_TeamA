import { useCallback, useEffect, useState } from "react";
import {
  getCurrentUser,
  getProjects,
  getSelectedProject,
  getToken,
  getUser,
  loginUser,
  logout as clearAuth,
  saveAuth,
  setSelectedProject,
} from "../services/api";
import { AuthContext } from "./authContextObject";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getUser());
  const [projects, setProjects] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(
    () => getSelectedProject() || ""
  );
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  const refreshProjects = useCallback(async () => {
    if (!getToken()) {
      setProjects([]);
      setActiveProjectId("");
      return [];
    }
    const list = await getProjects();
    setProjects(list);
    setActiveProjectId((prev) => {
      if (prev && list.some((p) => p.project_id === prev)) return prev;
      const firstId = list[0]?.project_id || "";
      setSelectedProject(firstId);
      return firstId;
    });
    return list;
  }, []);

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token) {
      return undefined;
    }

    async function bootstrapSession() {
      try {
        const current = await getCurrentUser();
        if (!active) return;
        setUser(current);
        saveAuth(token, current);
        await refreshProjects();
      } catch {
        if (active) {
          clearAuth();
          setUser(null);
          setProjects([]);
          setActiveProjectId("");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, [refreshProjects]);

  const login = useCallback(
    async (email, password) => {
      const data = await loginUser(email, password);
      setUser(data.user);
      await refreshProjects();
      return data;
    },
    [refreshProjects]
  );

  const logout = useCallback(() => {
    clearAuth();
    setUser(null);
    setProjects([]);
    setActiveProjectId("");
  }, []);

  const selectProject = useCallback((projectId) => {
    setActiveProjectId(projectId);
    setSelectedProject(projectId);
  }, []);

  const role = user?.role || "";
  const isManagerOrAdmin = role === "admin" || role === "project_manager";

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isManagerOrAdmin,
        loading,
        isAuthenticated: Boolean(user && getToken()),
        projects,
        activeProjectId,
        selectProject,
        refreshProjects,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
