import { useEffect, useState } from 'react';
import { api } from './api/client';
import IntakeForm from './components/IntakeForm';
import StudioEditor from './components/StudioEditor';
import TopNav from './components/TopNav';
import VerificationGate from './components/VerificationGate';

export default function App() {
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [currentStep, setCurrentStep] = useState('intake');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const refreshProjectsList = async () => {
    try {
      const res = await api.listProjects();
      setProjects(res.projects || []);
    } catch {
      // Backend might not be running yet; handled gracefully on actions
    }
  };

  useEffect(() => {
    refreshProjectsList();
  }, []);

  const syncProject = (project) => {
    setActiveProject(project);
    refreshProjectsList();
  };

  const handleCreateProject = async (formData) => {
    setError('');
    setIsSubmitting(true);
    try {
      const res = await api.createProject(formData);
      syncProject(res.project);
      setCurrentStep('verify');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectProject = async (id) => {
    setError('');
    try {
      const res = await api.getProject(id);
      const proj = res.project;
      setActiveProject(proj);
      if (proj.sections?.length > 0 && proj.status !== 'needs_verification') {
        setCurrentStep('studio');
      } else {
        setCurrentStep('verify');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await api.deleteProject(id);
      if (activeProject?.id === id) {
        setActiveProject(null);
        setCurrentStep('intake');
      }
      refreshProjectsList();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleNewProject = () => {
    setActiveProject(null);
    setError('');
    setCurrentStep('intake');
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B]">
      <TopNav
        projects={projects}
        activeProject={activeProject}
        currentStep={currentStep}
        onSelectStep={setCurrentStep}
        onSelectProject={handleSelectProject}
        onNewProject={handleNewProject}
        onDeleteProject={handleDeleteProject}
      />

      {currentStep === 'intake' && (
        <IntakeForm
          onSubmit={handleCreateProject}
          isSubmitting={isSubmitting}
          error={error}
        />
      )}

      {currentStep === 'verify' && activeProject && (
        <VerificationGate
          project={activeProject}
          onProjectUpdated={syncProject}
          onProceedToStudio={() => setCurrentStep('studio')}
        />
      )}

      {currentStep === 'studio' && activeProject && (
        <StudioEditor
          project={activeProject}
          onProjectUpdated={syncProject}
        />
      )}
    </div>
  );
}
