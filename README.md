# SiteSynth 🚀

SiteSynth is an advanced AI-powered website builder that allows users to generate fully functional, premiumly-designed, and entirely responsive websites by just providing a text prompt.

## Features ✨
- **AI Complete Code Generation:** Uses Groq to generate stunning, interactive webpage components and layouts using Tailwind CSS.
- **Dynamic AI Imagery:** Integrates with Pollinations.ai to generate completely contextual background images and photography on-the-fly.
- **Live Preview Environment:** A sandboxed `iframe` environment to instantly view and interact with generated websites.
- **Iterative AI Revisions:** Users can chat with the AI to refine color palettes, tweak features, or completely overhaul sections.
- **Community Publishing:** Share your generated projects to a public community board with persistent links.
- **Rollback System:** Built-in version control allowing users to view and restore any past generated revision.

## Tech Stack 🛠️
- **Frontend:** React, Tailwind CSS, Vite
- **Backend:** Node.js, Express, Prisma ORM
- **Database:** PostgreSQL (Neon)
- **AI Models:** Groq Platform (LLaMA 3)

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/anshuman025/SiteSynth.git
cd SiteSynth
```

### 2. Install Dependencies
Open two terminals:
```bash
# Terminal 1 - Client setup
cd client
npm install

# Terminal 2 - Server setup
cd server
npm install
```

### 3. Environment Variables
In the `server` directory, create a `.env` file and add the required keys:
```env
DATABASE_URL="your_postgresql_url"
GROQ_API_KEY="your_groq_api_key"
JWT_SECRET="your_secret_key"
PORT=3000
```

### 4. Database Setup
```bash
cd server
npx prisma generate
npx prisma db push
```

### 5. Running the Application
```bash
# Terminal 1 - Start the Frontend
cd client
npm run dev

# Terminal 2 - Start the Backend
cd server
npm run dev
```

The app will now be available on your local network/browser.
