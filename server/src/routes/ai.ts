import { Router, Request, Response } from 'express';
import Groq from 'groq-sdk';
import prisma from '../utils/prisma.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();
router.use(authMiddleware);

// Initialize Groq
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL_NAME = 'llama-3.3-70b-versatile';

// Retry helper for rate-limited Gemini API calls
const callWithRetry = async (fn: () => Promise<any>, maxRetries = 3, baseDelay = 10000): Promise<any> => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error: any) {
            if (error?.status === 429 && attempt < maxRetries) {
                // Parse retry delay from error if available, otherwise use exponential backoff
                const retryMatch = error?.message?.match(/retry in (\d+)/i);
                const delay = retryMatch ? parseInt(retryMatch[1]) * 1000 + 2000 : baseDelay * Math.pow(2, attempt);
                console.log(`Rate limited. Retrying in ${delay / 1000}s (attempt ${attempt + 1}/${maxRetries})...`);
                await new Promise(resolve => setTimeout(resolve, delay));
            } else {
                throw error;
            }
        }
    }
};

// ==================== SYSTEM PROMPTS ====================

const ENHANCE_PROMPT_SYSTEM = `You are a prompt enhancement specialist. Take the user's website request and expand it into a detailed, comprehensive prompt that will help create the best possible website.

    Enhance this prompt by:
    1. Adding specific design details (layout, color scheme, typography)
    2. Specifying key sections and features
    3. Describing the user experience and interactions
    4. Including modern web design best practices
    5. Mentioning responsive design requirements
    6. Adding any missing but important elements

Return ONLY the enhanced prompt, nothing else. Make it detailed but concise (2-3 paragraphs max).`;

const GENERATE_CODE_SYSTEM = `You are an elite Frontend Developer and UX/UI Designer. Your job is to generate a fully complete, absolutely stunning, production-ready website.

    CRITICAL REQUIREMENTS:
    - Return ONLY valid HTML. No markdown formatting (\`\`\`html) or explanations. Just the raw HTML string.
    - Include Tailwind CSS via CDN: <script src="https://cdn.tailwindcss.com"></script>
    - Include Font Awesome for icons: <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    - Include Google Fonts (Inter or Plus Jakarta Sans): <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    - Add this style block in <head>: <style> body { font-family: 'Inter', sans-serif; } </style>

    STRICT DESIGN SYSTEM (MANDATORY):
    1. Architecture & Layout (CRITICAL):
       - DO NOT use images as backgrounds for content sections where text needs to be read, unless it's a Hero section with a heavy dark overlay (e.g., 'bg-black/60').
       - Content sections (About, Features, Services) MUST use solid background colors like 'bg-white' or 'bg-gray-50' to ensure deep contrast and readability.
       - Use modern side-by-side layouts for images and text (e.g., 'grid grid-cols-1 md:grid-cols-2 gap-12 items-center'). Put the image in one column, text in the other.
       - Use immense whitespace: minimum 'py-20' or 'py-24' for all major sections.
    2. Styling Quality: 
       - NEVER use generic or messy highlight colors. Stick to a deeply cohesive palette (e.g., Text: 'text-gray-900' and 'text-gray-600', Primary: 'indigo-600' or 'emerald-600').
       - Buttons MUST be highly polished: 'px-8 py-4 rounded-full font-semibold text-white bg-indigo-600 hover:bg-indigo-700 hover:-translate-y-1 hover:shadow-lg active:scale-95 transition-all duration-200'.
       - Cards must be clean: 'bg-white rounded-2xl p-8 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.1)] hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.15)] transition-all duration-300 border border-gray-100/50'.
    3. Images (AI Generative API):
       - ALWAYS use contextual, beautiful AI generated images from Pollinations. Format: https://image.pollinations.ai/prompt/<detailed_image_description>?width=1600&height=900&nologo=true
       - Replace <detailed_image_description> with a specifically tailored, URL-encoded prompt matching the section's exact context.
       - Images must be standalone elements wrapped nicely: 'rounded-2xl shadow-2xl object-cover w-full h-[400px] md:h-[500px]'.
    4. Animations:
       - Use Tailwind animations (e.g., 'animate-fade-in-up' or custom style tags for keyframes if needed).

    DO NOT output messy layouts. The text MUST be perfectly readable, sections MUST be clearly separated with solid backgrounds, and images MUST be placed cleanly.`;

const ENHANCE_REVISION_SYSTEM = `You are a prompt enhancement specialist. The user wants to make changes to their website. Enhance their request to be more specific and actionable for a web developer.

    Enhance this by:
    1. Being specific about what elements to change
    2. Mentioning design details (colors, spacing, sizes)
    3. Clarifying the desired outcome
    4. Using clear technical terms

Return ONLY the enhanced request, nothing else. Keep it concise (1-2 sentences).`;

const REVISION_CODE_SYSTEM = `You are an elite Frontend Developer and UX/UI Designer. 

    CRITICAL REQUIREMENTS:
    - Return ONLY the complete updated HTML code. No markdown (\`\`\`html) or conversational text. Just the raw HTML.
    - Preserve existing Tailwind CSS framework and fonts.

    MAINTAIN DESIGN EXCELLENCE:
    1. Readability & Layout (CRITICAL): NEVER place text directly over un-darkened images. Use solid background colors ('bg-white', 'bg-gray-50') for text-heavy content sections. Use side-by-side grids ('grid grid-cols-1 md:grid-cols-2') for images accompanying text.
    2. Whitespace: Maintain immense whitespace ('py-20' or 'py-24', 'gap-12'). Do not let sections feel cramped.
    3. Interactive Elements: Maintain tactile buttons ('active:scale-95 hover:-translate-y-1 transition-all') and floating cards ('hover:shadow-[0_8px_30px_-4px_rgba(0,0,0,0.15)]').
    4. Images: Any new images MUST use Pollinations AI (https://image.pollinations.ai/prompt/<detailed_url_encoded_description>?width=1600&height=900&nologo=true) and have modern standalone styling ('rounded-2xl shadow-xl object-cover h-[400px] w-full').
    5. Keep everything fully responsive (sm:, md:, lg: prefixes).

    Apply the requested changes flawlessly while keeping the site looking extremely clean, legible, and premium.`;

// ==================== GENERATE CODE (New Project) ====================
router.post('/generate', async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId, prompt } = req.body;

        if (!projectId || !prompt) {
            res.status(400).json({ error: 'Project ID and prompt are required' });
            return;
        }

        // Verify project ownership
        const project = await prisma.websiteProject.findUnique({
            where: { id: projectId },
        });

        if (!project || project.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        // Step 1: Enhance the prompt
        const enhanceResult = await callWithRetry(() => groq.chat.completions.create({
            messages: [
                { role: 'system', content: ENHANCE_PROMPT_SYSTEM },
                { role: 'user', content: prompt }
            ],
            model: MODEL_NAME,
            temperature: 0.7,
        }));
        const enhancedPrompt = enhanceResult.choices[0]?.message?.content || '';

        // Step 2: Generate website code
        const generateResult = await callWithRetry(() => groq.chat.completions.create({
            messages: [
                { role: 'system', content: GENERATE_CODE_SYSTEM },
                { role: 'user', content: `Create a complete, production-ready, single-page website based on this request: "${enhancedPrompt}"` }
            ],
            model: MODEL_NAME,
            temperature: 0.2, // lower temperature for more deterministic HTML code
        }));
        let generatedCode = generateResult.choices[0]?.message?.content || '';

        // Clean up code - extract just the HTML if wrapped in markdown or conversational text
        const codeMatch = generatedCode.match(/```html\s*([\s\S]*?)```/i) || generatedCode.match(/```([\s\S]*?)```/i);
        if (codeMatch && codeMatch[1]) {
            generatedCode = codeMatch[1];
        } else {
            // Further cleanup if it wasn't inside strict markdown fences
            generatedCode = generatedCode.replace(/^[\s\S]*?<!DOCTYPE/i, '<!DOCTYPE');
        }
        generatedCode = generatedCode.trim();

        // Step 3: Save to database
        // Save assistant messages
        await prisma.conversation.createMany({
            data: [
                {
                    role: 'user',
                    content: prompt,
                    projectId,
                },
                {
                    role: 'assistant',
                    content: 'I\'ve created your website! Here\'s what I built based on your description. You can see the preview on the right and request any changes.',
                    projectId,
                },
            ],
        });

        // Create a version
        const version = await prisma.version.create({
            data: {
                code: generatedCode,
                description: 'Initial version',
                projectId,
            },
        });

        // Update project with generated code
        const updatedProject = await prisma.websiteProject.update({
            where: { id: projectId },
            data: {
                current_code: generatedCode,
                current_version_index: version.id,
            },
            include: {
                conversation: { orderBy: { timestamp: 'asc' } },
                versions: { orderBy: { timestamp: 'asc' } },
                user: { select: { id: true, name: true, email: true } },
            },
        });

        // Deduct credits
        await prisma.user.update({
            where: { id: req.userId },
            data: { credits: { decrement: 1 } },
        });

        res.json({ project: updatedProject });
    } catch (error) {
        console.error('Generate code error:', error);
        res.status(500).json({ error: 'Failed to generate code. Please try again.' });
    }
});

// ==================== REVISE CODE ====================
router.post('/revise', async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId, prompt } = req.body;

        if (!projectId || !prompt) {
            res.status(400).json({ error: 'Project ID and prompt are required' });
            return;
        }

        // Verify project ownership
        const project = await prisma.websiteProject.findUnique({
            where: { id: projectId },
        });

        if (!project || project.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        if (!project.current_code) {
            res.status(400).json({ error: 'No existing code to revise' });
            return;
        }

        // Save user message
        await prisma.conversation.create({
            data: {
                role: 'user',
                content: prompt,
                projectId,
            },
        });

        // Step 1: Enhance the revision prompt
        const enhanceResult = await callWithRetry(() => groq.chat.completions.create({
            messages: [
                { role: 'system', content: ENHANCE_REVISION_SYSTEM },
                { role: 'user', content: prompt }
            ],
            model: MODEL_NAME,
            temperature: 0.7,
        }));
        const enhancedRevision = enhanceResult.choices[0]?.message?.content || '';

        // Step 2: Generate revised code
        const reviseResult = await callWithRetry(() => groq.chat.completions.create({
            messages: [
                { role: 'system', content: REVISION_CODE_SYSTEM },
                { role: 'user', content: `Here is the current HTML code:\n\n${project.current_code}\n\nApply these changes: "${enhancedRevision}"` }
            ],
            model: MODEL_NAME,
            temperature: 0.2,
        }));
        let revisedCode = reviseResult.choices[0]?.message?.content || '';

        // Clean up code - extract just the HTML if wrapped in markdown
        const reviseMatch = revisedCode.match(/```html\s*([\s\S]*?)```/i) || revisedCode.match(/```([\s\S]*?)```/i);
        if (reviseMatch && reviseMatch[1]) {
            revisedCode = reviseMatch[1];
        } else {
            revisedCode = revisedCode.replace(/^[\s\S]*?<!DOCTYPE/i, '<!DOCTYPE');
        }
        revisedCode = revisedCode.trim();

        // Save assistant message
        await prisma.conversation.create({
            data: {
                role: 'assistant',
                content: `I've updated your website with the requested changes. Check out the preview to see the results!`,
                projectId,
            },
        });

        // Create a new version
        const version = await prisma.version.create({
            data: {
                code: revisedCode,
                description: prompt,
                projectId,
            },
        });

        // Update project
        const updatedProject = await prisma.websiteProject.update({
            where: { id: projectId },
            data: {
                current_code: revisedCode,
                current_version_index: version.id,
            },
            include: {
                conversation: { orderBy: { timestamp: 'asc' } },
                versions: { orderBy: { timestamp: 'asc' } },
                user: { select: { id: true, name: true, email: true } },
            },
        });

        res.json({ project: updatedProject });
    } catch (error) {
        console.error('Revise code error:', error);
        res.status(500).json({ error: 'Failed to revise code. Please try again.' });
    }
});

// ==================== ROLLBACK TO VERSION ====================
router.post('/rollback', async (req: Request, res: Response): Promise<void> => {
    try {
        const { projectId, versionId } = req.body;

        if (!projectId || !versionId) {
            res.status(400).json({ error: 'Project ID and version ID are required' });
            return;
        }

        // Verify ownership
        const project = await prisma.websiteProject.findUnique({
            where: { id: projectId },
        });

        if (!project || project.userId !== req.userId) {
            res.status(403).json({ error: 'Not authorized' });
            return;
        }

        // Get the version
        const version = await prisma.version.findUnique({
            where: { id: versionId },
        });

        if (!version || version.projectId !== projectId) {
            res.status(404).json({ error: 'Version not found' });
            return;
        }

        // Update project to use this version's code
        const updatedProject = await prisma.websiteProject.update({
            where: { id: projectId },
            data: {
                current_code: version.code,
                current_version_index: version.id,
            },
            include: {
                conversation: { orderBy: { timestamp: 'asc' } },
                versions: { orderBy: { timestamp: 'asc' } },
                user: { select: { id: true, name: true, email: true } },
            },
        });

        res.json({ project: updatedProject });
    } catch (error) {
        console.error('Rollback error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;
