import { useEffect, useState } from "react";
import { useParams } from "react-router-dom"
import { Loader2Icon } from "lucide-react";
import ProjectPreview from "../components/ProjectPreview";
import type { Project } from "../types";


const View = () => {
  const { projectId } = useParams();
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchCode = async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/community/${projectId}`);
      if (res.ok) {
        const data = await res.json();
        setCode(data.project.current_code);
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
  }, [projectId]);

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

export default View