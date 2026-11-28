#  CampusOrbit — Your Intelligent Campus Companion

<p align="center">
  <strong>One Campus. One Intelligent Assistant. Zero Academic Confusion.</strong>
</p>

<p align="center">
  An AI-powered campus companion designed to simplify student life by bringing academic information, attendance insights, curriculum guidance, examination preparation, and task management into one intelligent platform.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Project-Hackathon%20Prototype-ff7a18?style=for-the-badge" />
  <img src="https://img.shields.io/badge/AI-Powered-orange?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Status-Active-success?style=for-the-badge" />
</p>

---

## 🌐 Live Demo

**Experience CampusOrbit:** https://campusorbit-xi.vercel.app/

---

## 💡 The Problem

College students frequently struggle to manage multiple academic responsibilities because important information is scattered across different platforms, documents, notices, and schedules.

Students often face challenges such as:

- Keeping track of attendance and understanding attendance requirements.
- Finding relevant syllabus topics and curriculum information.
- Preparing efficiently for internal assessments and examinations.
- Managing assignments, deadlines, and academic tasks.
- Accessing academic information without navigating multiple documents and platforms.

Traditional campus information systems often provide information but lack an intelligent, personalized approach to helping students act on it.

## ✨ Our Solution

**CampusOrbit is an AI-powered intelligent campus companion that brings essential academic assistance into one unified platform.**

Instead of searching through multiple documents and systems, students can interact with an intelligent assistant that helps them understand academic information, organize responsibilities, and make better academic decisions.

CampusOrbit aims to transform scattered campus information into accessible, actionable, and student-friendly assistance.

---

## 🎯 Key Features

### 1. 🤖 AI-Powered Campus Assistant

- Natural-language interaction for academic queries.
- Context-aware responses using relevant academic information.
- Intelligent assistance for everyday student questions.
- AI-powered information retrieval and guidance.

### 2. 📊 Smart Attendance Assistance

- Attendance-related insights and calculations.
- Assistance in understanding attendance requirements.
- Identification of attendance-related academic risks.
- Guidance to help students plan their attendance.

### 3. 📚 Curriculum Intelligence

- Access to subject-wise syllabus information.
- Structured curriculum and programme roadmap.
- Assistance in finding relevant academic topics.
- Simplified access to learning-related information.

### 4. 📝 Examination Preparation

- Internal assessment syllabus assistance.
- Topic-based academic guidance.
- Assistance in organizing examination preparation.
- Quick access to relevant syllabus information.

### 5. ✅ Smart Task Management

- Academic task organization.
- Assignment and deadline tracking concepts.
- Assistance in prioritizing responsibilities.
- A centralized approach to managing student activities.

### 6. 🧠 Intelligent Information Retrieval

- Retrieval-augmented AI architecture.
- Contextual information retrieval.
- Structured academic knowledge storage.
- AI-generated responses grounded in available reference data.

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js |
| Backend | Python – FastAPI |
| AI / LLM | Groq API |
| Vector Database | ChromaDB |
| Relational Database | SQLite |
| Data Processing | Python, CSV, JSON |
| Deployment | Vercel (frontend) |

---

## 🏗️ System Architecture

CampusOrbit follows a modular architecture that connects the user interface, backend services, academic data, and AI-powered intelligence.

```text
                 STUDENT
                    |
                    v
          +-------------------+
          |   React Frontend  |
          |   CampusOrbit UI  |
          +-------------------+
                    |
                    v
          +-------------------+
          |    FastAPI        |
          |   Backend Layer   |
          +-------------------+
                    |
          +---------+----------+
          |                    |
          v                    v
 +----------------+   +----------------+
 |  AI Processing |   | Academic Data  |
 |   Groq API     |   |    SQLite      |
 +----------------+   +----------------+
          |
          v
 +-------------------+
 | ChromaDB Retrieval|
 | Academic Context  |
 +-------------------+
          |
          v
 +-------------------+
 | Intelligent       |
 | Response          |
 +-------------------+
          |
          v
       STUDENT
```

### How It Works

1. A student submits an academic query through the CampusOrbit interface.
2. The frontend communicates with the backend through API requests.
3. The backend identifies the relevant information required.
4. Academic context can be retrieved from structured datasets and the vector database.
5. The AI model processes the available context and generates a response.
6. The response is returned to the student through the interface.

---

## 📂 Project Data

CampusOrbit uses structured academic reference information alongside separate demonstration datasets.

### Academic Reference Data

The current prototype dataset includes:

- Subject-wise IA-1 syllabus topics.
- Subject-wise IA-2 syllabus topics.
- IA-1 timetable information.
- Programme roadmap information.

### Demonstration Data

Fictional sample data is maintained separately to demonstrate application functionality without presenting simulated information as actual student records.

### Data Transparency

The current dataset has known limitations:

- Verified student attendance records are not yet integrated.
- A complete academic calendar is pending.
- The complete weekly timetable is pending.
- IA-2 timetable information is pending.

The system should distinguish unavailable information from actual academic records. Demonstration data must not be interpreted as verified student information.

---

## ⚙️ Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

- Node.js and npm
- Python 3.10+
- Git
- Groq API key

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd CampusOrbit
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

### 3. Backend Setup

Open another terminal:

```bash
cd backend

python -m venv venv
```

Activate the virtual environment.

**Windows:**

```bash
venv\Scripts\activate
```

**macOS / Linux:**

```bash
source venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
uvicorn main:app --reload
```

### 4. Environment Configuration

Create a `.env` file in the backend directory.

```env
GROQ_API_KEY=your_groq_api_key
```

Configure other database and service variables according to your project configuration.

**Important:** Never commit API keys, credentials, or sensitive student information to GitHub.

---

## 🔐 Security & Data Privacy

CampusOrbit is designed with responsible data handling in mind.

- API credentials should be stored in environment variables.
- Sensitive student information should not be exposed publicly.
- Demonstration data should remain distinguishable from verified records.
- Access to personal academic information should be appropriately restricted.
- AI-generated responses should not replace official academic records or institutional decisions.

---

## 🚀 Future Enhancements

CampusOrbit has the potential to evolve into a comprehensive intelligent campus ecosystem.

Planned improvements include:

- [ ] Real-time attendance integration.
- [ ] Complete academic timetable integration.
- [ ] Academic calendar and examination notifications.
- [ ] Personalized study plans.
- [ ] Automated assignment reminders.
- [ ] AI-powered question generation and practice tests.
- [ ] Student performance analytics.
- [ ] Faculty and administrator dashboards.
- [ ] Mobile application support.
- [ ] Advanced multi-agent academic assistance.

---

## 🎯 Project Impact

CampusOrbit aims to make academic life more organized, accessible, and intelligent.

| Challenge | CampusOrbit's Approach |
|---|---|
| Scattered academic information | Centralized academic assistance |
| Attendance confusion | Attendance insights |
| Difficulty finding syllabus topics | Curriculum intelligence |
| Examination preparation | AI-powered academic guidance |
| Unorganized academic tasks | Smart task management |
| Repetitive information searches | Conversational AI assistance |

**Our vision:** To build a smarter campus experience where students spend less time searching for information and more time focusing on learning, growth, and achievement.

---

## 🏆 Hackathon Project

**CampusOrbit — Your Intelligent Campus Companion**

Built to explore how Artificial Intelligence, information retrieval, and intelligent automation can solve real-world student problems.

---

## 👥 Team 404 Boys Not Found

<p align="center">
  <strong>404 Boys Not Found</strong><br/>
  <em>Five Minds. One Vision. Smarter Campus Solutions.</em>
</p>

We are Team **404 Boys Not Found**, a collaborative team working towards building an intelligent, student-centric campus ecosystem through Artificial Intelligence and modern technology.

### Our Team Members

| USN | Name |
|---|---|
| 2392608015 | Seemakurthi Koushitha |
| 2392608074 | Vanshika |
| 2392608143 | Syed Shaguftah Mahnoor |
| 2392608119 | Siddhika K |
| 2392608056 | Pooja Chandrakar |

### 🤝 Our Mission

To transform everyday academic challenges into intelligent solutions and create a smarter, simpler, and more connected campus experience for students.

**Team 404 Boys Not Found** 🚀

---

## 👨‍💻 Contributing

Contributions, suggestions, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Commit your changes.
4. Push your branch.
5. Open a Pull Request.

---

## 📜 License

This project is developed as a hackathon prototype. Licensing and distribution terms can be specified by the project maintainers.

---

<p align="center">
  <strong>CampusOrbit</strong><br/>
  Making Campus Life Smarter, One Interaction at a Time. 🚀
  <br/><br/>
  <strong>Developed with ❤️ by Team 404 Boys Not Found</strong>
</p>
