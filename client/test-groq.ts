import Groq from 'groq-sdk';
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const run = async () => {
    const res = await groq.chat.completions.create({
        messages: [
            { role: 'system', content: `You are an elite Frontend Developer. Return ONLY valid HTML. No markdown. Use Tailwind. Include a hero section with a working image from https://loremflickr.com/1600/900/food` },
            { role: 'user', content: 'Create a food website' }
        ],
        model: 'llama-3.3-70b-versatile',
        temperature: 0.2
    });
    console.log(res.choices[0]?.message?.content?.substring(0, 1000));
};
run();
