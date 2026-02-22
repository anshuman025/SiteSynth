import React, { forwardRef, useRef, useImperativeHandle, useEffect, useState } from 'react';
import type { Project } from '../types';
import { iframeScript } from '../assets/assets';
import EditorPanel from './EditorPanel';

export interface ProjectPreviewProps {
    project: Project;
    isGenerating: boolean;
    device?: 'phone' | 'tablet' | 'desktop';
    showEditorPanel?: boolean;
}

export interface ProjectPreviewRef {
    getCode: () => string | undefined;
}

const ProjectPreview = forwardRef<ProjectPreviewRef, ProjectPreviewProps>(
    ({ project, isGenerating, device = 'desktop', showEditorPanel = true }, ref) => {
        
        // Defined the ref properly
        const iframeRef = useRef<HTMLIFrameElement>(null);
        // Tip: You could type 'any' using the interface from EditorPanel for stricter safety
        const [selectedElement, setSelectedElement] = useState<any>(null); 

        const resolutions = {
            phone: 'w-[412px]',
            tablet: 'w-[768px]',
            desktop: 'w-full'
        };
        
        useImperativeHandle(ref,()=>({
            getCode: ()=>{
                const doc = iframeRef.current?.contentDocument;
                if(!doc) return undefined;

                // 1.remove our selection class/ atrributes / otlines from all elements

                doc.querySelectorAll('.ai-selected-element.[data-ai-selected]').forEach
                ((el)=>{
                    el.classList.remove('ai-selected-element');
                    el.removeAttribute('data-ai-selected');
                    (el as HTMLElement).style.outline = '';
                })

                //2. remove i jected style +s crpipt from the document
                 const previewStyle = doc.getElementById('ai-preview-style');
                 if(previewStyle) previewStyle.remove();

                 const previewScript = doc.getElementById('ai-preview-script');
                 if(previewScript) previewScript.remove();

                 //3. serialize clean HTML
                 const html = doc.documentElement.outerHTML;
                 return html;
            }

        }))

        useEffect(() => {
            const handleMessage = (event: MessageEvent) => {
                // Security check: You might want to verify event.origin in production
                if (event.data.type === 'ELEMENT_SELECTED') {
                    setSelectedElement(event.data.payload);
                } else if (event.data.type === 'CLEAR_SELECTION') {
                    setSelectedElement(null);
                }
            };

            window.addEventListener('message', handleMessage);
            return () => window.removeEventListener('message', handleMessage);
        }, []);

        const handleUpdate = (updates: any) => {
            if (iframeRef.current?.contentWindow) {
                iframeRef.current.contentWindow.postMessage({
                    type: 'UPDATE_ELEMENT',
                    payload: updates
                }, '*');
            }
        };

        useImperativeHandle(ref, () => ({
            getCode: () => project.current_code
        }));

        const injectPreview = (html: string) => {
            if (!html) return '';
            if (!showEditorPanel) return html;

            return html.includes('</body>')
                ? html.replace('</body>', iframeScript + '</body>')
                : html + iframeScript;
        };

        return (
            <div className="relative h-full bg-gray-900 flex-1 rounded-xl overflow-hidden max-sm:ml-2">
                {project.current_code ? (
                    // FIX: Wrapped iframe and EditorPanel in a React Fragment (<>...</>)
                    <>
                        <iframe
                            ref={iframeRef} // FIX: Attached the ref to the iframe element
                            title="Project Preview" // Accessibility improvement
                            srcDoc={injectPreview(project.current_code)}
                            className={`h-full max-sm:w-full ${resolutions[device]} mx-auto bg-white transition-all`}
                        />
                        {showEditorPanel && selectedElement && (
                            <EditorPanel 
                                selectedElement={selectedElement}
                                onUpdate={handleUpdate} 
                                onClose={() => {
                                    setSelectedElement(null);
                                    if (iframeRef.current?.contentWindow) {
                                        iframeRef.current.contentWindow.postMessage({ type: 'CLEAR_SELECTION_REQUEST' }, '*');
                                    }
                                }}
                            />
                        )}
                    </>
                ) : isGenerating && (
                    <div className="flex items-center justify-center h-full text-white">
                        {/* Improved loading state visually */}
                        Loading preview...
                    </div>
                )}
            </div>
        );
    }
);

export default ProjectPreview;