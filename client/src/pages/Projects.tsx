import React, { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom';
import type { Project } from '../types';
import {
  ArrowBigDownDash,
  EyeIcon,
  EyeOffIcon,
  LaptopIcon,
  Loader2Icon,
  MessageSquareIcon,
  SaveIcon,
  SmartphoneIcon,
  TabletIcon,
  XIcon,
  Maximize2
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ProjectPreview, { type ProjectPreviewRef } from '../components/ProjectPreview';
import { useAuth } from '../context/AuthContext';

const API_URL = 'http://localhost:3000/api';

const Projects = () => {
  const { projectId } = useParams()
  const navigate = useNavigate()
  const { token } = useAuth();

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [isGenerating, setIsGenerating] = useState(false)
  const [device, setDevice] = useState<'phone' | 'tablet' | 'desktop'>('desktop')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  const previewRef = useRef<ProjectPreviewRef>(null)

  const fetchProject = async () => {
    if (!token) {
      navigate('/auth/signin');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        const p = data.project;
        setProject(p);
        setLoading(false);

        // If project has no code yet, trigger AI generation
        if (!p.current_code) {
          setIsGenerating(true);
          try {
            const aiRes = await fetch(`${API_URL}/ai/generate`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                projectId: p.id,
                prompt: p.initial_prompt,
              }),
            });

            if (aiRes.ok) {
              const aiData = await aiRes.json();
              setProject(aiData.project);
            }
          } catch (err) {
            console.error('AI generation error:', err);
          }
          setIsGenerating(false);
        }
      } else {
        setLoading(false);
      }
    } catch (err) {
      console.error('Error fetching project:', err);
      setLoading(false);
    }
  };

  const saveProject = async () => {
    if (!project || !token) return;
    setIsSaving(true);

    const code = previewRef.current?.getCode() || project.current_code;

    try {
      const res = await fetch(`${API_URL}/projects/${project.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ current_code: code }),
      });

      if (res.ok) {
        const data = await res.json();
        setProject(data.project);
      }
    } catch (err) {
      console.error('Error saving project:', err);
    }
    setIsSaving(false);
  };

  const downloadCode = () => {
    const code = previewRef.current?.getCode() || project?.current_code;
    if (!code) {
      if (isGenerating) {
        return
      }
      return
    }
    const element = document.createElement('a');
    const file = new Blob([code], { type: "text/html" });
    element.href = URL.createObjectURL(file)
    element.download = " index.html";
    document.body.appendChild(element)
    element.click();
  }

  const togglePublish = async () => {
    if (!project || !token) return;

    try {
      const res = await fetch(`${API_URL}/projects/${project.id}/publish`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setProject(prev => prev ? { ...prev, isPublished: data.project.isPublished } : null);
      }
    } catch (err) {
      console.error('Error toggling publish:', err);
    }
  };

  useEffect(() => {
    fetchProject()
  }, [])

  if (loading) {
    return (
      <div className='flex items-center justify-center h-screen'>
        <Loader2Icon className='size-7 animate-spin text-violet-200' />
      </div>
    )
  }

  return project ? (
    <div className='flex flex-col h-screen w-full bg-gray-900 text-white'>
      {/* navbar */}
      <div className='flex max-sm:flex-col sm:items-center gap-4 px-4 py-2'>
        {/* left */}
        <div className='flex items-center gap-2 sm:min-w-90 text-nowrap'>
          <img
            src='/favicon.svg'
            alt='logo'
            className='h-6 cursor-pointer'
            onClick={() => navigate('/')}
          />

          <div className='max-w-64 sm:max-w-xs'>
            <p className='text-sm capitalize truncate'>{project.name}</p>
            <p className='text-xs text-gray-400'>Previewing last saved version</p>
          </div>

          <div className='sm:hidden flex-1 flex justify-end'>
            {isMenuOpen ? (
              <MessageSquareIcon
                onClick={() => setIsMenuOpen(false)}
                className='size-6 cursor-pointer'
              />
            ) : (
              <XIcon
                onClick={() => setIsMenuOpen(true)}
                className='size-6 cursor-pointer'
              />
            )}
          </div>
        </div>

        {/* middle */}
        <div className='hidden sm:flex gap-2 bg-gray-950 p-1.5 rounded-md'>
          <SmartphoneIcon onClick={() => setDevice('phone')} className={`size-6 p-1 rounded cursor-pointer ${device === 'phone' ? 'bg-gray-700' : ''}`} />
          <TabletIcon onClick={() => setDevice('tablet')} className={`size-6 p-1 rounded cursor-pointer ${device === 'tablet' ? 'bg-gray-700' : ''}`} />
          <LaptopIcon onClick={() => setDevice('desktop')} className={`size-6 p-1 rounded cursor-pointer ${device === 'desktop' ? 'bg-gray-700' : ''}`} />
        </div>

        {/* right */}
        <div className='flex items-center justify-end gap-3 flex-1 text-xs sm:text-sm'>
          <button
            disabled={isSaving}
            onClick={saveProject}
            className='max-sm:hidden bg-gray-800 hover:bg-gray-700 px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm border border-gray-700'
          >
            {isSaving ? (
              <Loader2Icon className='animate-spin' size={16} />
            ) : (
              <SaveIcon size={16} />
            )}
            Save
          </button>

          <Link
            target='_blank'
            to={`/preview/${projectId}`}
            className='flex items-center gap-2 px-4 py-1 rounded sm:rounded-sm border border-gray-700'
          >
            <Maximize2 size={16} /> Preview
          </Link>

          <button
            onClick={downloadCode}
            className='bg-blue-700 hover:bg-blue-600 px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm'
          >
            <ArrowBigDownDash size={16} /> Download
          </button>

          <button
            onClick={togglePublish}
            className='bg-indigo-700 hover:bg-indigo-600 px-3.5 py-1 flex items-center gap-2 rounded sm:rounded-sm'
          >
            {project.isPublished ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
            {project.isPublished ? 'Unpublish' : 'Publish'}
          </button>
        </div>
      </div>

      {/* content */}
      <div className='flex-1 flex overflow-auto'>
        <Sidebar
          isMenuOpen={isMenuOpen}
          project={project}
          setProject={setProject}
          isGenerating={isGenerating}
          setIsGenerating={setIsGenerating}
        />
        <div className='flex-1 p-2 pl-0'>
          <ProjectPreview ref={previewRef} project={project} isGenerating={isGenerating} device={device} />
        </div>
      </div>
    </div>
  ) : (
    <div className='flex items-center justify-center h-screen'>
      <p className='text-2xl font-medium text-gray-200'>
        Unable to load Projects !!!
      </p>
    </div>
  )
}

export default Projects
