import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { Loader2Icon } from "lucide-react";
import ProjectPreview from "../components/ProjectPreview";
import type { Project } from "../types";


const Preview = () => {

  const { projectId, versionId } = useParams()
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchCode = async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        const project = data.project;

        let displayCode = project.current_code;
        if (versionId && project.versions) {
          const version = project.versions.find((v: any) => v.id === versionId);
          if (version) {
            displayCode = version.code;
          }
        }
        setCode(displayCode);
      } else {
        console.error('Failed to fetch project');
      }
    } catch (err) {
      console.error('Error fetching project:', err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchCode();
  }, [projectId, versionId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2Icon className="size-7 animate-spin text-indigo-200" />
      </div>
    )
  }

  return (
    <div className="h-screen">
      {code && <ProjectPreview project={{ current_code: code } as Project}
        isGenerating={false} showEditorPanel={false} />}
    </div>
  )
}

export default Preview