import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import AiThinkingStepper from './components/AiThinkingStepper';
import IntakeForm from './components/IntakeForm';
import ProjectsModal from './components/ProjectsModal';
import StudioEditor from './components/StudioEditor';
import TopNav from './components/TopNav';
import VerificationGate from './components/VerificationGate';

export default function App() {
  const [projects, setProjects] = useState([]);
  const [activeProject, setActiveProject] = useState(null);
  const [currentStep, setCurrentStep] = useState('intake');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingBusinessLabel, setPendingBusinessLabel] = useState('');
  const [showProjectsModal, setShowProjectsModal] = useState(false);
  const [error, setError] = useState('');

  const refreshProjectsList = useCallback(async () => {
    try {
      const res = await api.listProjects();
      setProjects(res.projects || []);
    } catch {
      // Backend might not be running yet; handled gracefully on actions
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .listProjects()
      .then((res) => {
        if (active) setProjects(res.projects || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const syncProject = (project) => {
    setActiveProject(project);
    refreshProjectsList();
  };

  const handleCreateProject = async (formData) => {
    setError('');
    setPendingBusinessLabel(String(formData.get('business_name') || ''));
    setIsSubmitting(true);
    try {
      const res = await api.createProject(formData);
      syncProject(res.project);
      setCurrentStep('verify');
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
      setPendingBusinessLabel('');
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

  if (currentStep === 'studio' && activeProject) {
    return (
      <StudioEditor
        key={activeProject.id}
        project={activeProject}
        onProjectUpdated={syncProject}
        onBackToVerify={() => setCurrentStep('verify')}
        onNewProject={handleNewProject}
      />
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <TopNav
        projects={projects}
        activeProject={activeProject}
        currentStep={currentStep}
        onSelectStep={setCurrentStep}
        onSelectProject={handleSelectProject}
        onNewProject={handleNewProject}
        onDeleteProject={handleDeleteProject}
        onOpenProjectsList={() => {
          refreshProjectsList();
          setShowProjectsModal(true);
        }}
      />

      <ProjectsModal
        isOpen={showProjectsModal}
        projects={projects}
        activeProjectId={activeProject?.id}
        onClose={() => setShowProjectsModal(false)}
        onSelectProject={handleSelectProject}
        onDeleteProject={handleDeleteProject}
      />

      {currentStep === 'intake' &&
        (isSubmitting ? (
          <AiThinkingStepper mode="intake" businessLabel={pendingBusinessLabel} />
        ) : (
          <IntakeForm
            onSubmit={handleCreateProject}
            isSubmitting={isSubmitting}
            error={error}
          />
        ))}

      {currentStep === 'verify' && activeProject && (
        <VerificationGate
          key={activeProject.id}
          project={activeProject}
          onProjectUpdated={syncProject}
          onProceedToStudio={() => setCurrentStep('studio')}
        />
      )}
    </div>
  );
}
