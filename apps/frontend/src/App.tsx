import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { StageGate } from './features/auth/session';
import { PublicLayout } from './layouts/PublicLayout';
import { StudentLayout } from './layouts/StudentLayout';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { TwoFactorPage } from './pages/TwoFactorPage';
import { TwoFactorSetupPage } from './pages/TwoFactorSetupPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';

// Loaded after login, so visitors download less.
const DashboardPage = lazy(async () => ({
  default: (await import('./pages/DashboardPage')).DashboardPage,
}));
const SubjectPage = lazy(async () => ({
  default: (await import('./pages/SubjectPage')).SubjectPage,
}));
const LessonsPage = lazy(async () => ({
  default: (await import('./pages/LessonsPage')).LessonsPage,
}));
const LessonPage = lazy(async () => ({ default: (await import('./pages/LessonPage')).LessonPage }));
const DocumentationPage = lazy(async () => ({
  default: (await import('./pages/DocumentationPage')).DocumentationPage,
}));
const BookmarksPage = lazy(async () => ({
  default: (await import('./pages/BookmarksPage')).BookmarksPage,
}));
const QuizHistoryPage = lazy(async () => ({
  default: (await import('./pages/QuizHistoryPage')).QuizHistoryPage,
}));
const QuizPage = lazy(async () => ({ default: (await import('./pages/QuizPage')).QuizPage }));
const AccountPage = lazy(async () => ({
  default: (await import('./pages/AccountPage')).AccountPage,
}));

export function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        {/* The two paths used in emails; the links must work whatever the session. */}
        <Route path="verification-email" element={<VerifyEmailPage />} />
        <Route path="reinitialisation" element={<ResetPasswordPage />} />
        <Route path="mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        <Route element={<StageGate stage="ANONYMOUS" />}>
          <Route path="connexion" element={<LoginPage />} />
          <Route path="inscription" element={<RegisterPage />} />
        </Route>
        <Route element={<StageGate stage="PENDING_2FA_SETUP" />}>
          <Route path="configuration-2fa" element={<TwoFactorSetupPage />} />
        </Route>
        <Route element={<StageGate stage="PENDING_2FA" />}>
          <Route path="verification" element={<TwoFactorPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<StageGate stage="FULL" />}>
        <Route element={<StudentLayout />}>
          <Route path="tableau-de-bord" element={<DashboardPage />} />
          <Route path="matieres/:year/:slug" element={<SubjectPage />} />
          <Route path="matieres/*" element={<Navigate to="/tableau-de-bord" replace />} />
          <Route path="lecons" element={<LessonsPage />} />
          <Route path="lecons/:slug" element={<LessonPage />} />
          <Route path="documentation-tunisienne" element={<DocumentationPage />} />
          <Route path="signets" element={<BookmarksPage />} />
          <Route path="quiz" element={<QuizHistoryPage />} />
          <Route path="quiz/:attemptId" element={<QuizPage />} />
          <Route path="compte" element={<AccountPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
