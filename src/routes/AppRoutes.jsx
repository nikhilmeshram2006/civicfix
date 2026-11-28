import { Route, Routes } from 'react-router-dom';
import { ForgotPassword } from '../pages/auth/ForgotPassword';
import { Login } from '../pages/auth/Login';
import { Register } from '../pages/auth/Register';
import { AssignedIssues } from '../pages/authority/AssignedIssues';
import { AuthorityIssueDetail } from '../pages/authority/AuthorityIssueDetail';
import { AuthorityLayout } from '../pages/authority/AuthorityLayout';
import { AuthorityProfile } from '../pages/authority/AuthorityProfile';
import { AuthorityDashboard } from '../pages/authority/Dashboard';
import { JurisdictionIssues } from '../pages/authority/JurisdictionIssues';
import { ProgressUpdates } from '../pages/authority/ProgressUpdates';
import { CitizenLayout } from '../pages/citizen/CitizenLayout';
import { CitizenDashboard } from '../pages/citizen/Dashboard';
import { MyReports } from '../pages/citizen/MyReports';
import { Notifications } from '../pages/citizen/Notifications';
import { Profile } from '../pages/citizen/Profile';
import { SavedReports } from '../pages/citizen/SavedReports';
import { Settings } from '../pages/citizen/Settings';
import { Analytics } from '../pages/console/Analytics';
import { AuditLogs } from '../pages/console/AuditLogs';
import { Categories } from '../pages/console/Categories';
import { ConsoleLayout } from '../pages/console/ConsoleLayout';
import { ConsoleDashboard } from '../pages/console/Dashboard';
import { IssueManagement } from '../pages/console/IssueManagement';
import { Jurisdictions } from '../pages/console/Jurisdictions';
import { Moderation } from '../pages/console/Moderation';
import { Users } from '../pages/console/Users';
import { Verification } from '../pages/console/Verification';
import { About } from '../pages/public/About';
import { Contact } from '../pages/public/Contact';
import { Explore } from '../pages/public/Explore';
import { Home } from '../pages/public/Home';
import { IssueDetails } from '../pages/public/IssueDetails';
import { ReportIssue } from '../pages/public/ReportIssue';
import { ROLES, ROUTES } from '../utils/constants';
import { NotFoundView, ProtectedRoute } from './ProtectedRoute';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Website */}
      <Route path={ROUTES.HOME} element={<Home />} />
      <Route path={ROUTES.EXPLORE} element={<Explore />} />
      <Route path={ROUTES.ISSUE_DETAILS} element={<IssueDetails />} />
      <Route path={ROUTES.ABOUT} element={<About />} />
      <Route path={ROUTES.CONTACT} element={<Contact />} />
      <Route path={ROUTES.LOGIN} element={<Login />} />
      <Route path={ROUTES.REGISTER} element={<Register />} />
      <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />

      {/* Account-Required Report Submission */}
      <Route
        path={ROUTES.REPORT}
        element={
          <ProtectedRoute
            allowedRoles={[ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.ADMIN]}
            authNotice="An account is required to submit a civic issue report. Sign in or create a free citizen account below."
          >
            <ReportIssue />
          </ProtectedRoute>
        }
      />

      {/* Citizen Dashboard */}
      <Route
        path={ROUTES.DASHBOARD}
        element={
          <ProtectedRoute allowedRoles={[ROLES.CITIZEN, ROLES.AUTHORITY, ROLES.ADMIN]}>
            <CitizenLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<CitizenDashboard />} />
        <Route path="reports" element={<MyReports />} />
        <Route path="saved" element={<SavedReports />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile" element={<Profile />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Private Government Portal (Stealth 404 for non-officials) */}
      <Route
        path={ROUTES.AUTHORITY}
        element={
          <ProtectedRoute allowedRoles={[ROLES.AUTHORITY]} stealth>
            <AuthorityLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AuthorityDashboard />} />
        <Route path="assigned" element={<AssignedIssues />} />
        <Route path="jurisdiction" element={<JurisdictionIssues />} />
        <Route path="issues/:id" element={<AuthorityIssueDetail />} />
        <Route path="updates" element={<ProgressUpdates />} />
        <Route path="profile" element={<AuthorityProfile />} />
      </Route>

      {/* Private Administrative Console (Stealth 404 for non-admins) */}
      <Route
        path={ROUTES.CONSOLE}
        element={
          <ProtectedRoute allowedRoles={[ROLES.ADMIN]} stealth>
            <ConsoleLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<ConsoleDashboard />} />
        <Route path="users" element={<Users />} />
        <Route path="verification" element={<Verification />} />
        <Route path="issues" element={<IssueManagement />} />
        <Route path="categories" element={<Categories />} />
        <Route path="jurisdictions" element={<Jurisdictions />} />
        <Route path="moderation" element={<Moderation />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="audit-logs" element={<AuditLogs />} />
      </Route>

      {/* 404 Catch-all */}
      <Route path="*" element={<NotFoundView />} />
    </Routes>
  );
}
