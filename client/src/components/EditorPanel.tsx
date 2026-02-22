import { X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

interface EditorPanelProps {
    // FIXED: Renamed 'selectedElements' to 'selectedElement' to match the prop usage below
    selectedElement: {
        tagName: string;
        className: string;
        text: string;
        styles: {
            padding: string;
            margin: string;
            backgroundColor: string;
            color: string;
            fontSize: string;
        };
    } | null;
    onUpdate: (updates: any) => void;
    onClose: () => void;
}

const EditorPanel = ({ selectedElement, onUpdate, onClose }: EditorPanelProps) => {
    // FIXED: Added useState to imports and initialized it here
    const [values, setValues] = useState(selectedElement);

    useEffect(() => {
        setValues(selectedElement);
    }, [selectedElement]);

    // FIXED: added check for !values to prevent crash if state isn't ready
    if (!selectedElement || !values) return null;

    const handleChange = (field: string, value: string) => {
        // FIXED: Removed the complex check here. Logic is separated: handleChange for root props, handleStyleChange for styles.
        const newValues = { ...values, [field]: value };
        setValues(newValues);
        onUpdate({ [field]: value });
    };

    const handleStyleChange = (styleName: string, value: string) => {
        const newStyles = { ...values.styles, [styleName]: value };
        setValues({ ...values, styles: newStyles });
        // FIXED: Ensure the structure matches what the parent likely expects
        onUpdate({ styles: { ...values.styles, [styleName]: value } });
    };

    return (
        <div className='absolute top-4 right-4 w-80 bg-white rounded-lg shadow-xl border border-gray-200 p-4 z-50 animate-fade-in fade-in '>
            <div className='flex justify-between items-center mb-4'>
                <h3 className='font-semibold text-gray-800'>Edit Element</h3>
                <button onClick={onClose} className='p-1 hover:bg-gray-100 rounded-full'>
                    <X className='w-4 h-4 text-gray-500' />
                </button>
            </div>
            
            <div className='space-y-3 text-black'>
                {/* Text Content */}
                <div>
                    {/* FIXED: 'font--medium' -> 'font-medium' */}
                    <label className='block text-xs font-medium text-gray-500 mb-1'>Text Content</label>
                    {/* FIXED: 'mid-h-20' -> 'min-h-20' */}
                    <textarea 
                        value={values.text} 
                        onChange={(e) => handleChange('text', e.target.value)} 
                        className='w-full text-sm p-2 border border-gray-400 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none min-h-20' 
                    />
                </div>

                {/* Class Name */}
                <div>
                    <label className='block text-xs font-medium text-gray-500 mb-1'>Class Name</label>
                    {/* CRITICAL FIX: 
                        1. value was bound to values.text (wrong) -> changed to values.className 
                        2. onChange was updating 'clasName' (typo) -> changed to 'className' 
                    */}
                    <input 
                        type='text' 
                        value={values.className || ''} 
                        onChange={(e) => handleChange('className', e.target.value)} 
                        className='w-full text-sm p-2 border border-gray-400 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none' 
                    />
                </div>

                {/* Padding & Margin */}
                <div className='grid grid-cols-2 gap-3'>
                    <div>
                        <label className='block text-xs font-medium text-gray-500 mb-1'>Padding</label>
                        <input 
                            type='text' 
                            value={values.styles.padding} 
                            onChange={(e) => handleStyleChange('padding', e.target.value)} 
                            className='w-full text-sm p-2 border border-gray-400 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none' 
                        />
                    </div>
                    <div>
                        <label className='block text-xs font-medium text-gray-500 mb-1'>Margin</label>
                        <input 
                            type='text' 
                            value={values.styles.margin} 
                            onChange={(e) => handleStyleChange('margin', e.target.value)} 
                            className='w-full text-sm p-2 border border-gray-400 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none' 
                        />
                    </div>
                </div>

                {/* Font Size */}
                <div className='grid grid-cols-2 gap-3'>
                    <div>
                        <label className='block text-xs font-medium text-gray-500 mb-1'>Font Size</label>
                        <input 
                            type='text' 
                            value={values.styles.fontSize} 
                            onChange={(e) => handleStyleChange('fontSize', e.target.value)} 
                            className='w-full text-sm p-2 border border-gray-400 rounded-md focus:ring-2 focus:ring-indigo-500 outline-none' 
                        />
                    </div>
                </div>

                {/* Colors */}
                <div className='grid grid-cols-2 gap-3'>
                    <div>
                        <label className='block text-xs font-medium text-gray-500 mb-1'>Background</label>
                        <div className='flex items-center gap-2 border border-gray-400 rounded-md p-1'>
                            <input 
                                type='color' 
                                value={values.styles.backgroundColor === 'rgba(0,0,0,0)' ? '#ffffff' : values.styles.backgroundColor} 
                                onChange={(e) => handleStyleChange('backgroundColor', e.target.value)} 
                                className='w-6 h-6 cursor-pointer' 
                            />
                            {/* FIXED: 'test-gray-600' -> 'text-gray-600' */}
                            <span className='text-xs text-gray-600 truncate'>{values.styles.backgroundColor}</span>
                        </div>
                    </div>
                    <div>
                        <label className='block text-xs font-medium text-gray-500 mb-1'>Text Color</label>
                        <div className='flex items-center gap-2 border border-gray-400 rounded-md p-1'>
                            {/* FIXED: Changed handleStyleChange key from 'textColor' to 'color' to match interface */}
                            <input 
                                type='color' 
                                value={values.styles.color} 
                                onChange={(e) => handleStyleChange('color', e.target.value)} 
                                className='w-6 h-6 cursor-pointer' 
                            />
                            <span className='text-xs text-gray-600 truncate'>{values.styles.color}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default EditorPanel;