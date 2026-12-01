import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { LanguageProvider } from "./context/LanguageContext";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Students from "./pages/Students";
import Teachers from "./pages/Teachers";
import Classes from "./pages/Classes";
import Subjects from "./pages/Subjects";
import Attendance from "./pages/Attendance";
import Examinations from "./pages/Examinations";
import Results from "./pages/Results";
import Fees from "./pages/Fees";
import Reports from "./pages/Reports";
import OnlineClasses from "./pages/OnlineClasses";
import ParentPortal from "./pages/ParentPortal";
import HomeworkSubmission from "./pages/HomeworkSubmission";
import TeacherParentChat from "./pages/TeacherParentChat";
import SchoolCalendar from "./pages/SchoolCalendar";
import SchoolAnnouncements from "./pages/SchoolAnnouncements";
import StudentPerformanceDashboard from "./pages/StudentPerformanceDashboard";

import "./App.css";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ThemeProvider>
          <LanguageProvider>
            <Routes>

          {/* ================= PUBLIC ================= */}

          <Route
            path="/login"
            element={<Login />}
          />

          {/* ================= ALL AUTHENTICATED USERS ================= */}

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "TEACHER",
                  "STUDENT",
                  "STUDENT",
                  "PARENT",
                ]}
              />
            }
          >
            <Route
              path="/dashboard"
              element={<Dashboard />}
            />
          </Route>

          {/* ================= ADMIN + TEACHER ================= */}

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "TEACHER",
                  "STUDENT",
                  "STUDENT",
                  "PARENT",
                ]}
              />
            }
          >
            <Route
              path="/parent-portal"
              element={<ParentPortal />}
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "TEACHER",
                ]}
              />
            }
          >
            <Route
              path="/students"
              element={<Students />}
            />

            <Route
              path="/classes"
              element={<Classes />}
            />

            <Route
              path="/subjects"
              element={<Subjects />}
            />

            <Route
              path="/reports"
              element={<Reports />}
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "TEACHER",
                  "STUDENT",
                ]}
              />
            }
          >
            <Route
              path="/attendance"
              element={<Attendance />}
            />

            <Route
              path="/exams"
              element={<Examinations />}
            />

            <Route
              path="/results"
              element={<Results />}
            />
          </Route>

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "TEACHER",
                  "STUDENT",
                  "PARENT",
                ]}
              />
            }
          >
            <Route
              path="/online-classes"
              element={<OnlineClasses />}
            />

            <Route
              path="/homework"
              element={<HomeworkSubmission />}
            />

            <Route
              path="/chat"
              element={<TeacherParentChat />}
            />

            <Route
              path="/calendar"
              element={<SchoolCalendar />}
            />

            <Route
              path="/announcements"
              element={<SchoolAnnouncements />}
            />

            <Route
              path="/performance"
              element={<StudentPerformanceDashboard />}
            />
          </Route>

          {/* ================= ADMIN + STUDENT ================= */}

          <Route
            element={
              <ProtectedRoute
                roles={[
                  "ADMIN",
                  "STUDENT",
                ]}
              />
            }
          >
            <Route
              path="/fees"
              element={<Fees />}
            />
          </Route>

          {/* ================= ADMIN ONLY ================= */}

          <Route
            element={
              <ProtectedRoute
                roles={["ADMIN"]}
              />
            }
          >
            <Route
              path="/teachers"
              element={<Teachers />}
            />
          </Route>

          {/* ================= DEFAULT ================= */}

          <Route
            path="/"
            element={
              <Navigate
                to="/dashboard"
                replace
              />
            }
          />

          {/* ================= UNKNOWN ================= */}

          <Route
            path="*"
            element={
              <Navigate
                to="/dashboard"
                replace
              />
            }
          />

            </Routes>
          </LanguageProvider>
        </ThemeProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;